import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { getAuth } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { getDocType, signOnlyOfficeConfig } from '@/lib/onlyoffice';

export async function POST(req: Request) {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { fileId } = (await req.json().catch(() => ({}))) as { fileId?: string };
  if (!fileId) return NextResponse.json({ error: 'fileId required' }, { status: 400 });

  const db = await getDb();
  const file = await db.collection('files').findOne({
    fileId,
    deleted: { $ne: true },
    $or: [{ ownerId: session.user.id }, { sharedWith: session.user.email.toLowerCase() }],
  });
  if (!file) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const appUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
  const documentServerUrl = (process.env.ONLYOFFICE_URL || 'http://localhost:8080').replace(/\/$/, '');
  const ext = file.name.split('.').pop()?.toLowerCase() || 'docx';

  const config: Record<string, unknown> = {
    documentType: getDocType(file.name),
    document: {
      fileType: ext,
      key: `${file.fileId}_v${file.version || 1}`,
      title: file.name,
      url: `${appUrl}/api/files/${file.fileId}/download`,
    },
    editorConfig: {
      callbackUrl: `${appUrl}/api/files/${file.fileId}/callback`,
      user: { id: session.user.id, name: session.user.email },
      customization: {
        uiTheme: 'theme-dark',
        about: false,
        customer: {
          name: 'Iteration',
          info: 'Iteration Office Suite',
          www: appUrl,
        },
        logo: {
          image: `${appUrl}/favicon.ico`,
          imageDark: `${appUrl}/favicon.ico`,
          url: appUrl,
        },
        compactHeader: true,
        feedback: false,
        help: false,
      },
    },
  };

  if (process.env.ONLYOFFICE_JWT_SECRET) {
    config.token = await signOnlyOfficeConfig(config);
  }

  return NextResponse.json({ config, documentServerUrl });
}
