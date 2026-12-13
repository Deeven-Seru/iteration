'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

declare global {
  interface Window {
    DocsAPI?: { DocEditor: new (id: string, config: Record<string, unknown>) => unknown };
  }
}

export default function EditorPage() {
  const { fileId } = useParams<{ fileId: string }>();
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const res = await fetch('/api/editor-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileId }),
      });
      if (!res.ok) {
        setError('Could not load editor config');
        return;
      }
      const { config, documentServerUrl } = (await res.json()) as {
        config: Record<string, unknown>;
        documentServerUrl: string;
      };
      if (cancelled) return;

      const script = document.createElement('script');
      script.src = `${documentServerUrl}/web-apps/apps/api/documents/api.js`;
      script.onload = () => {
        if (!cancelled && window.DocsAPI) {
          new window.DocsAPI.DocEditor('onlyoffice-editor', config);
        }
      };
      script.onerror = () => setError('Failed to load Iteration Document Server');
      document.body.appendChild(script);
    }
    init();
    return () => { cancelled = true; };
  }, [fileId]);

  return (
    <div className="editor-shell">
      <header className="editor-topbar">
        <a href="/">← Back to Iteration</a>
        <span style={{ color: 'var(--primary)', fontWeight: 700, fontSize: '.85rem' }}>Iteration Docs</span>
      </header>
      {error ? <p className="error" style={{ margin: 16 }}>{error}</p> : <div id="onlyoffice-editor" />}
    </div>
  );
}
