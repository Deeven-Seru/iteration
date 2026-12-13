import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { randomUUID } from 'node:crypto';
import { getAuth } from '@/lib/auth';
import { getBucket, getDb } from '@/lib/db';

export async function POST(req: Request) {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }
  const buf = Buffer.from(await file.arrayBuffer());
  const fileId = `it_${randomUUID().replace(/-/g, '')}`;

  const bucket = await getBucket();
  const uploadStream = bucket.openUploadStream(file.name, { metadata: { fileId, version: 1 } });
  await new Promise<void>((resolve, reject) => {
    uploadStream.on('finish', () => resolve());
    uploadStream.on('error', reject);
    uploadStream.end(buf);
  });

  const doc = {
    fileId,
    name: file.name,
    ownerId: session.user.id,
    ownerEmail: session.user.email,
    gridfsId: uploadStream.id,
    size: buf.length,
    version: 1,
    updatedAt: new Date().toISOString(),
  };
  const db = await getDb();
  await db.collection('files').insertOne(doc);
  return NextResponse.json({ file: doc }, { status: 201 });
}
