import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { getAuth } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function PATCH(req: Request, { params }: { params: Promise<{ fileId: string }> }) {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { fileId } = await params;
  const { name } = (await req.json().catch(() => ({}))) as { name?: string };
  const trimmed = name?.trim();
  if (!trimmed) return NextResponse.json({ error: 'Name required' }, { status: 400 });

  const db = await getDb();
  const existing = await db.collection('files').findOne({ fileId, ownerId: session.user.id, deleted: { $ne: true } });
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const dot = existing.name.lastIndexOf('.');
  const ext = dot > 0 ? existing.name.slice(dot) : '';
  const base = trimmed.replace(/\.[^.]+$/, '').trim() || 'Untitled';
  const finalName = `${base}${ext}`;

  await db.collection('files').updateOne(
    { fileId, ownerId: session.user.id },
    { $set: { name: finalName, updatedAt: new Date().toISOString() } }
  );
  return NextResponse.json({ ok: true, name: finalName });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ fileId: string }> }) {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { fileId } = await params;
  const db = await getDb();
  const res = await db.collection('files').updateOne(
    { fileId, ownerId: session.user.id },
    { $set: { deleted: true, updatedAt: new Date().toISOString() } }
  );
  if (res.matchedCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
