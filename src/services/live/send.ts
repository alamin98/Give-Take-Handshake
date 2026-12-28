import { ServiceError } from '../types';
/** Web version: the picture is a blob or data link. */
export async function sendFile(url: string, uri: string, headers: Record<string, string>) {
  const body = await (await fetch(uri)).blob();
  const r = await fetch(url, { method: 'PUT', headers, body }).catch(() => { throw new ServiceError('offline'); });
  if (!r.ok) throw new Error(`upload ${r.status}`);
}
