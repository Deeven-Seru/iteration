import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { randomUUID } from 'node:crypto';
import { getAuth } from '@/lib/auth';
import { getBucket, getDb } from '@/lib/db';

export async function GET() {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = await getDb();
  const files = await db
    .collection('files')
    .find({
      deleted: { $ne: true },
      $or: [{ ownerId: session.user.id }, { sharedWith: session.user.email.toLowerCase() }],
    })
    .sort({ updatedAt: -1 })
    .toArray();
  return NextResponse.json({ files });
}

export async function POST(req: Request) {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { name?: string; type?: string };
  const ext = body.type || '.docx';
  const fileName = `${(body.name || 'Untitled').trim()}${ext}`;
  const fileId = `it_${randomUUID().replace(/-/g, '')}`;

  const bucket = await getBucket();
  const uploadStream = bucket.openUploadStream(fileName, { metadata: { fileId, version: 1 } });
  await new Promise<void>((resolve, reject) => {
    uploadStream.on('finish', () => resolve());
    uploadStream.on('error', reject);
    uploadStream.end(Buffer.alloc(0));
  });

  const now = new Date().toISOString();
  const doc = {
    fileId,
    name: fileName,
    ownerId: session.user.id,
    ownerEmail: session.user.email,
    gridfsId: uploadStream.id,
    size: 0,
    version: 1,
    updatedAt: now,
  };
  const db = await getDb();
  await db.collection('files').insertOne(doc);
  return NextResponse.json({ file: doc }, { status: 201 });
}
