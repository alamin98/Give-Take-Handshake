import { AppState } from 'react-native';
import { config, isLive } from '@/config';
import { AdminQueue, Post, ServiceError, Services, User } from '../types';
import type { Session } from './types';
import { makeSession } from './session';
import { forgetUploads, Slot, upload } from './upload';

const listeners = new Set<() => void>();
let me: { at: number; p: Promise<User | null> } | null = null, session: Session | undefined;
const login = () => (session ??= makeSession());
const changed = () => { me = null; listeners.forEach((l) => l()); };

const CODES: Record<string, ServiceError['code']> = { not_found: 'not_found', not_allowed: 'not_allowed', bad_input: 'not_allowed', suspended: 'not_allowed', login: 'not_allowed', ai_busy: 'ai_busy', too_many: 'too_many' };
async function call<T = void>(name: string, input: object = {}): Promise<T> {
  const token = await login().token();
  const r = await fetch(`${config.apiUrl}/v1/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(input), signal: AbortSignal.timeout(30_000) }).catch(() => { throw new ServiceError('offline'); });
  const x = (await r.json().catch(() => null)) as { data?: T; error?: { code: string; message: string } } | null;
  if (!r.ok || !x || x.error) throw new ServiceError(CODES[x?.error?.code ?? ''] ?? 'server', x?.error?.message);
  return x.data as T;
}
/** A change: afterwards every open screen loads again. */
const change = async <T = void>(name: string, input: object = {}) => { const out = await call<T>(name, input); changed(); return out; };
const slot = (kind: 'item' | 'id') => () => call<Slot>('uploads/create', { kind });
const keys = (photos: string[]) => Promise.all(photos.map((p) => upload(p, 'item', slot('item'))));

if (isLive) {
  // News arrives when the person comes back to the app, and every two minutes while it is open.
  AppState.addEventListener('change', (s) => { if (s === 'active') changed(); });
  setInterval(() => { if (AppState.currentState === 'active' && listeners.size) changed(); }, 120_000);
}

export const liveServices: Services = {
  subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
  now: Date.now,
  auth: {
    me() {
      if (!me || Date.now() - me.at > 60_000) { const p = call<User | null>('auth/me'); me = { at: Date.now(), p }; p.catch(() => { if (me?.p === p) me = null; }); }
      return me.p;
    },
    async signInWithGoogle() { await login().signIn(); return change<User>('auth/start', { adult: true }); },
    async signOut() { await login().signOut(); forgetUploads(); changed(); },
    savePhone: (phone, whatsapp) => change('auth/savePhone', { phone, whatsapp }),
    saveArea: (area) => change('auth/saveArea', { area }),
    async submitId(kind, photo) { await change('auth/submitId', { kind, key: await upload(photo, 'id', slot('id')) }); },
    async deleteAccount() { await call('auth/deleteAccount'); await login().forget(); forgetUploads(); changed(); },
  },
  posts: {
    feed: (q) => call('posts/feed', q), get: (id) => call('posts/get', { id }), mine: () => call('posts/mine'),
    submit: async (d) => { const { answers: _a, writtenBy: _w, ...x } = d; return change<Post>('posts/submit', { ...x, photos: await keys(d.photos) }); },
    setPaused: (id, paused) => change('posts/setPaused', { id, paused }), renew: (id) => change('posts/renew', { id }), remove: (id) => change('posts/remove', { id }), askPersonToReview: (id) => change('posts/askPersonToReview', { id }), countShare: (id) => call('posts/countShare', { id }),
  },
  requests: {
    gate: (postId) => call('requests/gate', { postId }), limits: () => call('requests/limits'), send: (postId, x) => change('requests/send', { postId, ...x }), get: (id) => call('requests/get', { id }), mine: () => call('requests/mine'),
    mineFor: async (postId) => ((await liveServices.auth.me()) ? call('requests/mineFor', { postId }) : null), forPost: (postId) => call('requests/forPost', { postId }), withdraw: (id) => change('requests/withdraw', { id }),
  },
  handover: {
    select: (requestId) => change('handover/select', { requestId }), cancel: (postId, reason) => change('handover/cancel', { postId, reason }), reportNumber: (requestId, reason) => change('handover/reportNumber', { requestId, reason }), fixNumber: (requestId, phone) => change('handover/fixNumber', { requestId, phone }),
    markGiven: (postId) => change('handover/markGiven', { postId }), undoGiven: (postId) => change('handover/undoGiven', { postId }), confirmReceived: (requestId, thanks) => change('handover/confirmReceived', { requestId, thanks }), notReceived: (requestId, reason, note) => change('handover/notReceived', { requestId, reason, note }),
    noShow: (postId, next) => change('handover/noShow', { postId, next }), replyNoShow: (requestId, answer, note) => change('handover/replyNoShow', { requestId, answer, note }), giveUp: (requestId) => change('handover/giveUp', { requestId }), contact: (postId) => call('handover/contact', { postId }),
  },
  ai: { describe: async (photos) => call('ai/describe', { photos: await keys(photos) }), rewrite: (text, how) => call('ai/rewrite', { text, how }), summary: (postId) => call('ai/summary', { postId }) },
  notices: {
    list: async () => ((await liveServices.auth.me()) ? call('notices/list') : []), unread: async () => ((await liveServices.auth.me()) ? call('notices/unread') : 0), markRead: (id) => change('notices/markRead', { id }), remind: (what) => call('notices/remind', { what }),
  },
  safety: {
    report: (x) => change('safety/report', x), block: (userId) => change('safety/block', { userId }), blocked: () => call('safety/blocked'), unblock: (userId) => change('safety/unblock', { userId }), appeal: (what, text) => call('safety/appeal', { what, text }),
  },
  admin: { queue: () => call<AdminQueue>('admin/queue'), decide: (name, x) => change(`admin/${name}`, x) },
};
