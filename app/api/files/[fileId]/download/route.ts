import { NextResponse } from 'next/server';
import { getBucket, getDb } from '@/lib/db';

export async function GET(_req: Request, { params }: { params: Promise<{ fileId: string }> }) {
  const { fileId } = await params;
  const db = await getDb();
  const file = await db.collection('files').findOne({ fileId });
  if (!file) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const bucket = await getBucket();
  const stream = bucket.openDownloadStream(file.gridfsId);
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const body = Buffer.concat(chunks);
  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(file.name)}"`,
    },
  });
}
