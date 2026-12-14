'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';

type FileItem = {
  fileId: string; name: string; size: number; version: number; updatedAt: string; ownerId: string;
};

type NavTab = 'all' | 'recent' | 'shared';
type ViewMode = 'list' | 'grid';

function extClass(name: string) {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  if (['xls', 'xlsx', 'ods', 'csv'].includes(ext)) return 'ext-cell';
  if (['ppt', 'pptx', 'odp'].includes(ext)) return 'ext-slide';
  return 'ext-word';
}

export default function Dashboard() {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();
  const [files, setFiles] = useState<FileItem[]>([]);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<NavTab>('all');
  const [view, setView] = useState<ViewMode>('list');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!session?.user) return;
    const res = await fetch('/api/files', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { files?: FileItem[] };
      setFiles(data.files || []);
    }
  }, [session?.user]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!isPending && !session?.user) router.push('/sign-in');
  }, [isPending, session?.user, router]);

  async function create(type: string) {
    setBusy(true);
    try {
      const res = await fetch('/api/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Untitled', type }),
      });
      const data = (await res.json()) as { file?: FileItem };
      if (data.file) router.push(`/f/${data.file.fileId}`);
    } finally { setBusy(false); }
  }

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.set('file', file);
      const res = await fetch('/api/files/upload', { method: 'POST', body: form });
      const data = (await res.json()) as { file?: FileItem };
      if (data.file) router.push(`/f/${data.file.fileId}`);
    } finally { setBusy(false); }
  }

  async function renameFile(e: React.MouseEvent, file: FileItem) {
    e.stopPropagation();
    const dot = file.name.lastIndexOf('.');
    const base = dot > 0 ? file.name.slice(0, dot) : file.name;
    const ext = dot > 0 ? file.name.slice(dot) : '';
    const next = prompt(`New file name (${ext} extension locked):`, base);
    if (!next || !next.trim() || next.trim() === base) return;
    await fetch(`/api/files/${file.fileId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: next.trim() }),
    });
    load();
  }

  async function shareFile(e: React.MouseEvent, file: FileItem) {
    e.stopPropagation();
    const email = prompt(`Share "${file.name}" with email:`);
    if (!email) return;
    const res = await fetch(`/api/files/${file.fileId}/share`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (res.ok) alert(`Shared with ${email}`);
  }

  async function deleteFile(e: React.MouseEvent, file: FileItem) {
    e.stopPropagation();
    if (!confirm(`Delete "${file.name}"?`)) return;
    await fetch(`/api/files/${file.fileId}`, { method: 'DELETE' });
    load();
  }

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    let list = files;
    if (tab === 'shared') list = list.filter((f) => f.ownerId !== session?.user?.id);
    if (tab === 'recent') list = list.slice(0, 12);
    if (q) list = list.filter((f) => f.name.toLowerCase().includes(q));
    return list;
  }, [files, tab, search, session?.user?.id]);

  if (!session?.user) return null;

  return (
    <div className="oo-shell">
      <aside className="oo-sidebar">
        <div className="oo-brand"><span className="oo-dot" /> Iteration</div>
        <button className="btn-primary" disabled={busy} onClick={() => create('.docx')}>+ New Document</button>
        <button className="btn-ghost" disabled={busy} onClick={() => create('.xlsx')}>+ New Spreadsheet</button>
        <button className="btn-ghost" disabled={busy} onClick={() => create('.pptx')}>+ New Presentation</button>
        <label className="oo-upload">
          Upload file
          <input type="file" onChange={upload} disabled={busy} />
        </label>
        <nav className="oo-nav">
          <button className={tab === 'all' ? 'active' : ''} onClick={() => setTab('all')}>All Documents</button>
          <button className={tab === 'recent' ? 'active' : ''} onClick={() => setTab('recent')}>Recent</button>
          <button className={tab === 'shared' ? 'active' : ''} onClick={() => setTab('shared')}>Shared with me</button>
        </nav>
      </aside>

      <div className="oo-main">
        <header className="oo-topbar">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search Iteration files..." />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="oo-view-toggle">
              <button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')}>List</button>
              <button className={view === 'grid' ? 'active' : ''} onClick={() => setView('grid')}>Grid</button>
            </div>
            <span style={{ color: 'var(--muted)', fontSize: '.85rem' }}>{session.user.email}</span>
            <button className="btn-ghost" onClick={async () => { await authClient.signOut(); router.push('/sign-in'); }}>Sign out</button>
          </div>
        </header>

        <main className="oo-content">
          <div className="oo-head">
            <h1>{tab === 'all' ? 'All Documents' : tab === 'recent' ? 'Recent' : 'Shared with me'}</h1>
            <span>{filtered.length} {filtered.length === 1 ? 'file' : 'files'}</span>
          </div>

          {view === 'list' ? (
            <table className="oo-table">
              <thead><tr><th>Name</th><th>Version</th><th>Modified</th><th style={{ textAlign: 'right' }}>Actions</th></tr></thead>
              <tbody>
                {filtered.map((f) => {
                  const ext = f.name.split('.').pop()?.slice(0, 4).toUpperCase() || 'DOC';
                  return (
                    <tr key={f.fileId} onClick={() => router.push(`/f/${f.fileId}`)}>
                      <td style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span className={`ext-badge ${extClass(f.name)}`}>{ext}</span>
                        <strong>{f.name}</strong>
                      </td>
                      <td>v{f.version}</td>
                      <td>{new Date(f.updatedAt).toLocaleDateString()}</td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button className="btn-ghost" style={{ padding: '4px 9px', marginRight: 6 }} onClick={(e) => renameFile(e, f)}>Rename</button>
                        <button className="btn-ghost" style={{ padding: '4px 9px', marginRight: 6 }} onClick={(e) => shareFile(e, f)}>Share</button>
                        <button className="btn-ghost" style={{ padding: '4px 9px', color: '#ff8a8a' }} onClick={(e) => deleteFile(e, f)}>Delete</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="oo-grid">
              {filtered.map((f) => {
                const ext = f.name.split('.').pop()?.slice(0, 4).toUpperCase() || 'DOC';
                return (
                  <div className="oo-card" key={f.fileId} onClick={() => router.push(`/f/${f.fileId}`)}>
                    <span className={`ext-badge ${extClass(f.name)}`}>{ext}</span>
                    <strong style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.name}</strong>
                    <small style={{ color: 'var(--muted)' }}>v{f.version} · {new Date(f.updatedAt).toLocaleDateString()}</small>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
