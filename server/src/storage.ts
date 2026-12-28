import { AwsClient } from 'aws4fetch';

export interface Storage {
  /** A link that lets the phone upload one file directly, for 10 minutes. */
  putUrl(bucket: 'items' | 'ids', key: string): Promise<{ url: string; headers: Record<string, string> }>;
  getUrl(bucket: 'ids', key: string): Promise<string>;
  publicUrl(key: string): string;
  stat(bucket: 'items' | 'ids', key: string): Promise<{ size: number; type: string } | null>;
  read(key: string): Promise<Uint8Array>;
  remove(bucket: 'items' | 'ids', keys: string[]): Promise<void>;
}
export const MAX_BYTES = 1_500_000;

export function s3Storage(): Storage {
  const base = (process.env.AWS_ENDPOINT_URL_S3 ?? '').replace(/\/$/, '');
  const aws = new AwsClient({ accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? '', secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? '', region: process.env.AWS_REGION ?? 'ap-southeast-1', service: 's3' });
  const at = (bucket: string, key: string) => `${base}/${bucket}/${key}`;
  const signed = async (method: string, url: string, headers: Record<string, string>, seconds: number) => {
    const u = new URL(url); u.searchParams.set('X-Amz-Expires', String(seconds));
    return (await aws.sign(new Request(u, { method, headers }), { aws: { signQuery: true, allHeaders: true } })).url;
  };
  return {
    async putUrl(bucket, key) {
      const headers: Record<string, string> = { 'content-type': 'image/jpeg', ...(bucket === 'items' ? { 'cache-control': 'public, max-age=31536000, immutable' } : {}) };
      return { url: await signed('PUT', at(bucket, key), headers, 600), headers };
    },
    getUrl: (bucket, key) => signed('GET', at(bucket, key), {}, 300),
    publicUrl: (key) => at('items', key),
    async stat(bucket, key) {
      const r = await aws.fetch(at(bucket, key), { method: 'HEAD' });
      return r.ok ? { size: Number(r.headers.get('content-length') ?? 0), type: r.headers.get('content-type') ?? '' } : null;
    },
    async read(key) { const r = await aws.fetch(at('items', key)); if (!r.ok) throw new Error(`photo ${r.status}`); return new Uint8Array(await r.arrayBuffer()); },
    async remove(bucket, keys) { for (const k of keys) { const r = await aws.fetch(at(bucket, k), { method: 'DELETE' }); if (!r.ok && r.status !== 404) throw new Error(`could not delete a file: ${r.status}`); } },
  };
}
export const thumbOf = (key: string) => key.replace(/\.jpg$/, '_s.jpg');

/** Uploads, reads and deletes a tiny file the same way the app does, and checks that ID photos stay private. */
export async function checkStorage(s: Storage) {
  const body = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), key = 'check/ping.jpg', out: Record<string, unknown> = {};
  for (const bucket of ['items', 'ids'] as const) {
    const slot = await s.putUrl(bucket, key); out[`${bucket}_put`] = (await fetch(slot.url, { method: 'PUT', headers: slot.headers, body })).status; out[`${bucket}_stat`] = (await s.stat(bucket, key))?.size ?? null;
  }
  const open = s.publicUrl(key); out.items_open = (await fetch(open)).status; out.ids_open = (await fetch(open.replace('/items/', '/ids/'))).status; out.ids_signed = (await fetch(await s.getUrl('ids', key))).status;
  await s.remove('items', [key]); await s.remove('ids', [key]);
  return { ok: out.items_put === 200 && out.ids_put === 200 && out.items_open === 200 && (out.ids_open as number) >= 400 && out.ids_signed === 200, at: open, ...out };
}
