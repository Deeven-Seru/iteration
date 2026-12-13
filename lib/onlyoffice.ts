import { SignJWT } from 'jose';

export function getDocType(name: string): 'word' | 'cell' | 'slide' {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  if (['xls', 'xlsx', 'ods', 'csv'].includes(ext)) return 'cell';
  if (['ppt', 'pptx', 'odp'].includes(ext)) return 'slide';
  return 'word';
}

export async function signOnlyOfficeConfig(payload: Record<string, unknown>): Promise<string> {
  const secret = process.env.ONLYOFFICE_JWT_SECRET || 'iteration-jwt-secret';
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('2h')
    .sign(new TextEncoder().encode(secret));
}
