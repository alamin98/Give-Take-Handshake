import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { sendFile } from './send';

export interface Slot { key: string; full: { url: string; headers: Record<string, string> }; small?: { url: string; headers: Record<string, string> } }

/** Shrinks a photo on the phone. Saving it again also removes hidden data such as the GPS place it was taken. */
async function shrink(uri: string, edge: number, compress: number) {
  const first = await ImageManipulator.manipulate(uri).renderAsync(), big = Math.max(first.width, first.height), c = ImageManipulator.manipulate(uri);
  if (big > edge) c.resize(first.width >= first.height ? { width: edge } : { height: edge });
  return (await (await c.renderAsync()).saveAsync({ compress, format: SaveFormat.JPEG })).uri;
}
const sent = new Map<string, Promise<string>>();
/** Uploads a photo once and returns its key. Links to photos that are already online come back unchanged. */
export function upload(uri: string, kind: 'item' | 'id', slot: () => Promise<Slot>): Promise<string> {
  if (/^https?:/.test(uri) && uri.includes('/posts/')) return Promise.resolve(uri);
  const id = `${kind}:${uri}`; let p = sent.get(id);
  if (!p) {
    p = (async () => {
      const [full, small, s] = await Promise.all([shrink(uri, kind === 'id' ? 1600 : 1280, 0.68), kind === 'item' ? shrink(uri, 720, 0.55) : null, slot()]);
      await Promise.all([sendFile(s.full.url, full, s.full.headers), small && s.small ? sendFile(s.small.url, small, s.small.headers) : null]);
      return s.key;
    })();
    sent.set(id, p); p.catch(() => sent.delete(id));
  }
  return p;
}
export const forgetUploads = () => sent.clear();
