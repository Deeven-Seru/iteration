import { NextResponse } from 'next/server';
import { getBucket, getDb } from '@/lib/db';

export async function POST(req: Request, { params }: { params: Promise<{ fileId: string }> }) {
  const { fileId } = await params;
  const body = (await req.json().catch(() => ({}))) as { status?: number; url?: string };

  if ((body.status === 2 || body.status === 6) && body.url) {
    const res = await fetch(body.url);
    if (!res.ok) return NextResponse.json({ error: 1 });
    const buf = Buffer.from(await res.arrayBuffer());
    const db = await getDb();
    const file = await db.collection('files').findOne({ fileId });
    if (!file) return NextResponse.json({ error: 1 });

    const nextVersion = (file.version || 1) + 1;
    const bucket = await getBucket();
    const uploadStream = bucket.openUploadStream(file.name, { metadata: { fileId, version: nextVersion } });
    await new Promise<void>((resolve, reject) => {
      uploadStream.on('finish', () => resolve());
      uploadStream.on('error', reject);
      uploadStream.end(buf);
    });

    await db.collection('files').updateOne(
      { fileId },
      { $set: { gridfsId: uploadStream.id, size: buf.length, version: nextVersion, updatedAt: new Date().toISOString() } }
    );
  }

  return NextResponse.json({ error: 0 });
}
