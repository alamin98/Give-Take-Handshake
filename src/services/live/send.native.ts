import { File } from 'expo-file-system';
import { fetch } from 'expo/fetch';
import { ServiceError } from '../types';
export async function sendFile(url: string, uri: string, headers: Record<string, string>) {
  const r = await fetch(url, { method: 'PUT', headers, body: await new File(uri).bytes() }).catch(() => { throw new ServiceError('offline'); });
  if (!r.ok) throw new Error(`upload ${r.status}`);
}
