import AsyncStorage from '@react-native-async-storage/async-storage';
import { kmOf } from '@/lib/areas';
import { bn, DAY, dateOfBn, HOUR, nextMonthStart } from '@/lib/bn';
import { AiDraft, Category, ItemRequest, Limits, Notice, Post, RequestGate, ServiceError, Services, User } from '../types';
import { Db, NEW, RAHIM, SABINA, seed } from './seed';

const KEY = 'handshake-demo-db';
const MONTH_MAX = 2, PENDING_MAX = 3, CATEGORY_GAP = 90 * DAY, REPLY_WAIT = 3 * DAY, NO_SHOW_WAIT = DAY;

let db: Db | null = null;
let loading: Promise<Db> | null = null;
const listeners = new Set<() => void>();

async function load(): Promise<Db> {
  if (db) return db;
  loading ??= AsyncStorage.getItem(KEY).catch(() => null).then((raw) => {
    try { const x = raw ? (JSON.parse(raw) as Db) : null; db = x && x.v === seed().v ? x : seed(); } catch { db = seed(); }
    return db;
  });
  return loading;
}
const now = () => Date.now() + (db?.offset ?? 0);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Every read goes through here: latency, offline mode and timed rules. */
async function read<T>(fn: (d: Db) => T, ms = 180): Promise<T> {
  const d = await load();
  await wait(d.settings.slow ? 1800 : ms);
  if (d.settings.offline) throw new ServiceError('offline');
  tick(d);
  return JSON.parse(JSON.stringify(fn(d) ?? null)) as T;
}
async function write<T>(fn: (d: Db) => T, ms = 350): Promise<T> {
  const d = await load();
  await wait(d.settings.slow ? 1800 : ms);
  if (d.settings.offline) throw new ServiceError('offline');
  tick(d);
  const out = fn(d);
  await save();
  return JSON.parse(JSON.stringify(out ?? null)) as T;
}
async function save() { await AsyncStorage.setItem(KEY, JSON.stringify(db)).catch(() => {}); listeners.forEach((l) => l()); }

const uid = (d: Db, p: string) => `${p}-${++d.seq}`;
const meOf = (d: Db): User => { const u = d.users.find((x) => x.id === d.meId); if (!u) throw new ServiceError('not_allowed'); return u; };
const postOf = (d: Db, id: string): Post => { const p = d.posts.find((x) => x.id === id); if (!p || p.status === 'deleted') throw new ServiceError('not_found'); return p; };
const reqOf = (d: Db, id: string): ItemRequest => { const r = d.requests.find((x) => x.id === id); if (!r) throw new ServiceError('not_found'); return r; };
const userOf = (d: Db, id: string) => d.users.find((u) => u.id === id)!;
const ownPost = (d: Db, id: string) => { const p = postOf(d, id); if (p.donorId !== d.meId) throw new ServiceError('not_allowed'); return p; };
const ownReq = (d: Db, id: string) => { const r = reqOf(d, id); if (r.userId !== d.meId) throw new ServiceError('not_allowed'); return r; };
const notify = (d: Db, userId: string, x: Pick<Notice, 'icon' | 'title' | 'body' | 'href'>) => d.notices.unshift({ id: uid(d, 'n'), userId, at: now(), read: false, ...x });
const withCount = (d: Db, p: Post): Post => ({ ...p, requestCount: d.requests.filter((r) => r.postId === p.id && !['withdrawn', 'cancelled'].includes(r.status)).length });
const short = (p: Post) => p.title.split(' · ')[0];

function complete(d: Db, p: Post, by: Post['completedBy'], thanks?: string) {
  p.status = 'completed'; p.completedBy = by; p.thanks = thanks;
  const r = d.requests.find((x) => x.id === p.selectedRequestId); if (r) r.status = 'received';
  userOf(d, p.donorId).given++;
}
const refundLimit = (d: Db, r: ItemRequest) => { const u = userOf(d, r.userId); u.received = u.received.filter((x) => x.postId !== r.postId); };

/** Rules that a real backend would run on a schedule. */
function tick(d: Db) {
  const t = now(); let changed = false;
  for (const p of d.posts) {
    if (p.status === 'live' && t > p.expiresAt && !d.requests.some((r) => r.postId === p.id && r.status === 'pending')) {
      p.status = 'expired'; changed = true;
      notify(d, p.donorId, { icon: 'clock', title: `${short(p)}: মেয়াদ শেষ`, body: '১৪ দিনে কেউ চাননি, আবার চালু করতে পারেন', href: `/my-post/${p.id}` });
    }
    if (p.status === 'given' && p.givenAt && t > p.givenAt + REPLY_WAIT) {
      const r = d.requests.find((x) => x.id === p.selectedRequestId);
      if (r?.status === 'given') { complete(d, p, 'timeout'); changed = true; notify(d, p.donorId, { icon: 'check', title: `${short(p)}: দান সম্পন্ন`, body: '৩ দিনে কোনো আপত্তি আসেনি', href: `/given-status/${p.id}` }); }
    }
  }
  for (const r of d.requests) if (r.status === 'no_show_check') {
    const at = (r as ItemRequest & { checkAt?: number }).checkAt ?? t;
    if (t > at + NO_SHOW_WAIT) { countNoShow(d, r); changed = true; }
  }
  if (changed) void save();
}
function countNoShow(d: Db, r: ItemRequest) {
  r.status = 'no_show'; refundLimit(d, r);
  const u = userOf(d, r.userId); u.noShows++;
  if (u.noShows >= 2) { u.blockedUntil = now() + 30 * DAY; u.noShows = 0; notify(d, u.id, { icon: 'info', title: '৩০ দিন অনুরোধ বন্ধ', body: 'দুইবার বাছাই হয়েও নিতে যাননি', href: '/limits' }); }
}
function limitsOf(d: Db, u: User): Limits {
  const t = now(), start = new Date(t); start.setDate(1); start.setHours(0, 0, 0, 0);
  const categoryUntil: Limits['categoryUntil'] = {};
  for (const x of u.received) if (x.at + CATEGORY_GAP > t) categoryUntil[x.category] = Math.max(categoryUntil[x.category] ?? 0, x.at + CATEGORY_GAP);
  return { month: u.received.filter((x) => x.at >= start.getTime()).length, monthMax: MONTH_MAX, pending: d.requests.filter((r) => r.userId === u.id && r.status === 'pending').length, pendingMax: PENDING_MAX, resetsAt: nextMonthStart(t), noShows: u.noShows, blockedUntil: u.blockedUntil && u.blockedUntil > t ? u.blockedUntil : undefined, categoryUntil };
}
function gateOf(d: Db, postId: string): RequestGate {
  const u = d.users.find((x) => x.id === d.meId), p = postOf(d, postId);
  if (!u) return { ok: false, why: 'login' };
  if (p.donorId === u.id) return { ok: false, why: 'own' };
  if (d.requests.some((r) => r.postId === postId && r.userId === u.id && !['withdrawn', 'cancelled'].includes(r.status))) return { ok: false, why: 'exists' };
  if (p.status !== 'live') return { ok: false, why: 'closed' };
  if (!u.phone) return { ok: false, why: 'phone' };
  if (u.idStatus === 'pending') return { ok: false, why: 'id_pending' };
  if (u.idStatus !== 'approved') return { ok: false, why: 'id' };
  const l = limitsOf(d, u);
  if (l.blockedUntil) return { ok: false, why: 'blocked', until: l.blockedUntil };
  if (l.month >= l.monthMax) return { ok: false, why: 'month', until: l.resetsAt };
  if (l.categoryUntil[p.category]) return { ok: false, why: 'category', until: l.categoryUntil[p.category] };
  if (l.pending >= l.pendingMax) return { ok: false, why: 'pending' };
  return { ok: true };
}

const BATTERY = { id: 'battery', q: 'ব্যাটারি কতক্ষণ চলে?', options: ['১ ঘণ্টার কম', '১-৩ ঘণ্টা', 'জানি না'] };
const USED = { id: 'used', q: 'কত দিন ব্যবহার করেছেন?', options: ['১ বছরের কম', '১-৩ বছর', '৩ বছরের বেশি'] };
const PROBLEM = { id: 'problem', q: 'কোনো সমস্যা আছে?', options: ['সমস্যা নেই', 'আছে, লিখব'] };
/** Only what the demo photo really shows. Age, battery and faults are asked, never guessed. */
const AI: Record<string, AiDraft> = {
  laptop1: { title: 'ল্যাপটপ', category: 'laptop', condition: 'good', description: 'রুপালি রঙের ল্যাপটপ। বাইরের দিকটা ভালো আছে।', included: [], questions: [USED, BATTERY, PROBLEM] },
  laptop2: { title: 'ল্যাপটপ', category: 'laptop', condition: 'good', description: 'ল্যাপটপ, সাথে চার্জার। কিবোর্ডের ওপর একটু ধুলো আছে।', included: ['চার্জার'], questions: [USED, BATTERY, PROBLEM] },
  table1: { title: 'পড়ার টেবিল ও চেয়ার', category: 'furniture', condition: 'good', description: 'কাঠের পড়ার টেবিল, সাথে নীল চেয়ার।', included: ['চেয়ার'], questions: [USED, PROBLEM] },
  table2: { title: 'কাঠের ডেস্ক', category: 'furniture', condition: 'good', description: 'ড্রয়ার সহ কাঠের ডেস্ক।', included: ['ড্রয়ার'], questions: [USED, PROBLEM] },
  books: { title: 'বই', category: 'book', condition: 'fair', description: 'এক বান্ডিল পুরোনো বই। মলাটে দাগ আছে।', included: [], questions: [{ id: 'which', q: 'কী ধরনের বই?', options: ['স্কুল', 'এইচএসসি', 'গল্প', 'অন্য'] }] },
  clothes: { title: 'শীতের কাপড়', category: 'clothes', condition: 'good', description: 'ভাঁজ করা পাঁচটি গরম কাপড়।', included: [], questions: [{ id: 'size', q: 'কার মাপের?', options: ['শিশু', 'নারী', 'পুরুষ', 'মেশানো'] }, PROBLEM] },
};
const PHONE_RE = /(\+?88)?01[3-9](?:[ -]?\d){8}/;
const latin = (s: string) => s.replace(/[০-৯]/g, (c) => String('০১২৩৪৫৬৭৮৯'.indexOf(c)));
const BANNED = /ওষুধ|ঔষধ|ট্যাবলেট|সিরাপ|অস্ত্র|ছুরি|সোনা|গয়না|খাবার|চাল|ডাল/;
const MONEY = /টাকা|৳|বিকাশ|দাম|খরচ দিলে/;

export const mockServices: Services = {
  subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
  now,
  auth: {
    me: async () => { const d = await load(); return JSON.parse(JSON.stringify(d.users.find((u) => u.id === d.meId) ?? null)); },
    accounts: async () => { const d = await load(); return d.users.filter((u) => [SABINA, RAHIM, NEW].includes(u.id)); },
    signInWithGoogle: (id) => write((d) => { d.meId = id ?? NEW; return meOf(d); }, 700),
    signOut: () => write((d) => { d.meId = null; }),
    savePhone: (phone, whatsapp) => write((d) => { const u = meOf(d); u.phone = phone; u.whatsapp = whatsapp; }),
    saveArea: (area) => write((d) => { meOf(d).area = area; }),
    submitId: async () => {
      await write((d) => { meOf(d).idStatus = 'pending'; });
      const mode = db!.settings.id, who = db!.meId;
      if (mode === 'pending') return;
      setTimeout(() => { void (async () => {
        const u = db?.users.find((x) => x.id === who); if (!u || u.idStatus !== 'pending' || !db) return;
        u.idStatus = mode === 'approve' ? 'approved' : mode === 'reject' ? 'rejected' : 'unreadable';
        notify(db, u.id, mode === 'approve' ? { icon: 'check', title: 'আইডি যাচাই হয়েছে', body: 'এখন অনুরোধ পাঠাতে পারবেন', href: '/id-status' } : { icon: 'info', title: 'আইডি যাচাই হয়নি', body: 'কারণ দেখে আবার চেষ্টা করুন', href: '/id-status' });
        await save();
      })(); }, 3500);
    },
    deleteAccount: () => write((d) => {
      const u = meOf(d);
      d.posts.forEach((p) => { if (p.donorId === u.id) p.status = 'deleted'; });
      d.requests.forEach((r) => { if (r.userId === u.id && r.status === 'pending') r.status = 'withdrawn'; });
      Object.assign(u, { phone: undefined, idStatus: 'none', received: [], given: 0 }); d.meId = null;
    }),
  },
  posts: {
    feed: (q) => read((d) => {
      const hidden = new Set(d.blocks.flatMap(([a, b]) => (a === d.meId ? [b] : b === d.meId ? [a] : [])));
      const text = q.text?.trim().toLowerCase();
      return d.posts.filter((p) => p.status === 'live' && !hidden.has(p.donorId)
        && (!q.categories?.length || q.categories.includes(p.category)) && (!q.conditions?.length || q.conditions.includes(p.condition))
        && (!text || `${p.title} ${p.description}`.toLowerCase().includes(text)))
        .map((p) => ({ ...withCount(d, p), km: q.area ? kmOf(q.area, p.area) : undefined })).filter((p) => !q.maxKm || p.km === undefined || p.km <= q.maxKm)
        .sort((a, b) => (q.sort === 'new' ? 0 : Math.round(a.km ?? 0) - Math.round(b.km ?? 0)) || b.createdAt - a.createdAt);
    }, 500),
    get: (id) => read((d) => withCount(d, postOf(d, id))),
    mine: () => read((d) => d.posts.filter((p) => p.donorId === d.meId && p.status !== 'deleted').sort((a, b) => b.createdAt - a.createdAt).map((p) => withCount(d, p))),
    submit: (x) => write((d) => {
      const u = meOf(d), t = now(), text = `${x.title} ${x.description}`;
      let status: Post['status'] = 'live', reviewNote: string | undefined;
      if (PHONE_RE.test(latin(text))) { status = 'needs_change'; reviewNote = 'phone'; }
      else if (MONEY.test(text)) { status = 'needs_change'; reviewNote = 'money'; }
      else if (BANNED.test(text)) { status = 'held'; reviewNote = 'banned'; }
      else if (d.settings.ai === 'hold') { status = 'held'; reviewNote = 'unsure'; }
      const base = { title: x.title.trim(), category: x.category ?? ('other' as Category), condition: x.condition ?? ('good' as const), description: x.description.trim(), included: x.included, photos: x.photos, area: x.area, times: x.times, pickupDays: x.pickupDays, status, reviewNote, createdAt: t, selectOpensAt: t + DAY, expiresAt: t + 14 * DAY };
      const old = x.id ? d.posts.find((p) => p.id === x.id && p.donorId === u.id) : undefined;
      if (old) { const keep = old.status === 'live' && status === 'live' ? { createdAt: old.createdAt, selectOpensAt: old.selectOpensAt, expiresAt: old.expiresAt } : {}; Object.assign(old, base, keep); return withCount(d, old); }
      const p: Post = { id: uid(d, 'p'), donorId: u.id, donorName: u.name.split(' ')[0], donorGiven: u.given, views: 0, shares: 0, requestCount: 0, ...base };
      d.posts.unshift(p); return p;
    }, 1200),
    setPaused: (id, paused) => write((d) => { ownPost(d, id).status = paused ? 'paused' : 'live'; }),
    renew: (id) => write((d) => { const p = ownPost(d, id), t = now(); Object.assign(p, { status: 'live', createdAt: t, selectOpensAt: t + DAY, expiresAt: t + 14 * DAY }); }),
    remove: (id) => write((d) => { const p = ownPost(d, id); p.status = 'deleted'; d.requests.forEach((r) => { if (r.postId === id && r.status === 'pending') { r.status = 'not_selected'; notify(d, r.userId, { icon: 'info', title: `${short(p)}: দাতা পোস্ট সরিয়েছেন`, body: 'আপনার সীমা থেকে কিছু কাটেনি', href: '/requests' }); } }); }),
    askPersonToReview: (id) => write((d) => { const p = ownPost(d, id); p.status = 'held'; }),
    countShare: (id) => write((d) => { const p = d.posts.find((k) => k.id === id); if (p) p.shares++; }, 0),
  },
  requests: {
    gate: (id) => read((d) => gateOf(d, id), 60),
    limits: () => read((d) => limitsOf(d, meOf(d))),
    send: (postId, x) => write((d) => {
      const g = gateOf(d, postId); if (!g.ok) throw new ServiceError('not_allowed', g.why);
      const u = meOf(d), p = postOf(d, postId);
      const r: ItemRequest = { id: uid(d, 'r'), postId, userId: u.id, ...x, area: u.area, km: Math.max(1, Math.round(kmOf(u.area, postOf(d, postId).area))), receivedBefore: u.received.length, createdAt: now(), status: 'pending', aiFlag: /বিক্রি|সবগুলো|যত আছে/.test(x.note) ? 'বিক্রির জন্য হতে পারে' : undefined };
      d.requests.push(r); notify(d, p.donorId, { icon: 'info', title: `${short(p)}: নতুন অনুরোধ`, body: `${bn(withCount(d, p).requestCount)} জন চেয়েছেন`, href: `/choose/${p.id}` });
      return r;
    }, 700),
    get: (id) => read((d) => reqOf(d, id)),
    mine: () => read((d) => d.requests.filter((r) => r.userId === d.meId && r.status !== 'withdrawn').sort((a, b) => b.createdAt - a.createdAt).map((r) => ({ ...r, post: withCount(d, d.posts.find((p) => p.id === r.postId)!) }))),
    mineFor: (postId) => read((d) => d.requests.find((r) => r.postId === postId && r.userId === d.meId && !['withdrawn', 'cancelled'].includes(r.status)) ?? null, 60),
    forPost: (postId) => read((d) => {
      const p = ownPost(d, postId);
      return d.requests.filter((r) => r.postId === postId && !['withdrawn', 'cancelled'].includes(r.status))
        .sort((a, b) => Number(!!a.aiFlag) - Number(!!b.aiFlag) || a.createdAt - b.createdAt)
        .map((r) => (r.id === p.selectedRequestId ? { ...r, name: userOf(d, r.userId).name, phone: userOf(d, r.userId).phone } : r));
    }),
    withdraw: (id) => write((d) => { ownReq(d, id).status = 'withdrawn'; }),
  },
  handover: {
    select: (id) => write((d) => {
      const r = reqOf(d, id), p = ownPost(d, r.postId), t = now();
      if (p.status !== 'live' || t < p.selectOpensAt || !['pending', 'not_selected'].includes(r.status)) throw new ServiceError('not_allowed');
      r.status = 'selected'; Object.assign(p, { status: 'reserved', selectedRequestId: id, pickupBy: t + p.pickupDays * DAY });
      userOf(d, r.userId).received.push({ postId: p.id, category: p.category, at: t });
      notify(d, r.userId, { icon: 'gift', title: 'আপনি বাছাই হয়েছেন!', body: `${short(p)} · ${dateOfBn(p.pickupBy!)} মধ্যে নিন`, href: `/selected/${id}` });
      d.requests.forEach((o) => { if (o.postId === p.id && o.id !== id && o.status === 'pending') { o.status = 'not_selected'; notify(d, o.userId, { icon: 'info', title: `${short(p)} অন্য একজন পেয়েছেন`, body: 'আপনার সীমা থেকে কিছু কাটেনি', href: '/requests' }); } });
    }),
    cancel: (postId, reason) => write((d) => {
      const p = ownPost(d, postId), r = d.requests.find((x) => x.id === p.selectedRequestId);
      if (r) { r.status = 'cancelled'; refundLimit(d, r); notify(d, r.userId, { icon: 'info', title: `${short(p)}: দান বাতিল হয়েছে`, body: `কারণ: ${reason}। আপনার সীমা ফেরত দেওয়া হয়েছে`, href: '/requests' }); }
      Object.assign(p, { status: 'deleted', selectedRequestId: undefined });
    }),
    reportNumber: (id, reason) => write((d) => { const r = reqOf(d, id), p = postOf(d, r.postId); const toReceiver = p.donorId === d.meId; r.numberProblem = toReceiver ? reason : r.numberProblem; notify(d, toReceiver ? r.userId : p.donorId, { icon: 'phone', title: 'আপনাকে ফোনে পাওয়া যাচ্ছে না', body: '২৪ ঘণ্টার মধ্যে নম্বর মিলিয়ে নিন', href: toReceiver ? `/fix-phone/${id}` : '/edit-phone' }); }),
    fixNumber: (id, phone) => write((d) => { const r = ownReq(d, id), p = postOf(d, r.postId); if (phone) meOf(d).phone = phone; r.numberProblem = undefined; notify(d, p.donorId, { icon: 'phone', title: phone ? 'নতুন নম্বর এসেছে' : 'গ্রহীতার ফোন এখন চালু', body: 'আবার ফোন করে দেখুন', href: `/handover/${p.id}` }); }),
    markGiven: (postId) => write((d) => { const p = ownPost(d, postId), r = reqOf(d, p.selectedRequestId!); Object.assign(p, { status: 'given', givenAt: now() }); r.status = 'given'; notify(d, r.userId, { icon: 'gift', title: `${short(p)} হাতে পেয়েছেন?`, body: `${p.donorName} বলেছেন দিয়ে দিয়েছেন। জানান`, href: `/received/${r.id}` }); }),
    undoGiven: (postId) => write((d) => { const p = ownPost(d, postId), r = reqOf(d, p.selectedRequestId!); if (r.status !== 'given') throw new ServiceError('not_allowed'); Object.assign(p, { status: 'reserved', givenAt: undefined }); r.status = 'selected'; }),
    confirmReceived: (id, thanks) => write((d) => { const r = ownReq(d, id), p = postOf(d, r.postId); complete(d, p, 'receiver', thanks || undefined); notify(d, p.donorId, { icon: 'check', title: `${short(p)} নতুন হাতে পৌঁছেছে`, body: thanks ? `${userOf(d, r.userId).name.split(' ')[0]}: “${thanks}”` : 'গ্রহীতা পেয়েছেন বলে জানিয়েছেন', href: `/given-status/${p.id}` }); }),
    notReceived: (id, reason) => write((d) => { const r = ownReq(d, id), p = postOf(d, r.postId); r.status = 'not_received'; notify(d, p.donorId, { icon: 'info', title: `${short(p)}: গ্রহীতা বলছেন পাননি`, body: `কারণ: ${reason}। আমরা দুই পক্ষের কথা শুনব`, href: `/given-status/${p.id}` }); }),
    noShow: (postId, next) => write((d) => {
      const p = ownPost(d, postId), r = reqOf(d, p.selectedRequestId!), t = now();
      Object.assign(r, { status: 'no_show_check', checkAt: t }); notify(d, r.userId, { icon: 'info', title: 'আপনি কি নিতে যাননি?', body: '২৪ ঘণ্টার মধ্যে আপনার কথা জানান', href: `/no-show-reply/${r.id}` });
      Object.assign(p, { status: 'live', selectedRequestId: undefined, pickupBy: undefined });
      if (next === 'choose') { p.selectOpensAt = t; d.requests.forEach((o) => { if (o.postId === p.id && o.status === 'not_selected') { o.status = 'pending'; notify(d, o.userId, { icon: 'clock', title: `${short(p)}: আবার সুযোগ আছে`, body: 'দরকার না থাকলে অনুরোধ তুলে নিন', href: '/requests' }); } }); }
      else Object.assign(p, { createdAt: t, selectOpensAt: t + DAY, expiresAt: t + 14 * DAY });
    }),
    replyNoShow: (id) => write((d) => { const r = ownReq(d, id); r.status = 'not_received'; refundLimit(d, r); }),
    giveUp: (id) => write((d) => { const r = ownReq(d, id), p = postOf(d, r.postId), t = now(); r.status = 'cancelled'; refundLimit(d, r); Object.assign(p, { status: 'live', selectedRequestId: undefined, pickupBy: undefined, selectOpensAt: t }); d.requests.forEach((o) => { if (o.postId === p.id && o.status === 'not_selected') o.status = 'pending'; }); notify(d, p.donorId, { icon: 'info', title: `${short(p)}: গ্রহীতা নিতে পারবেন না`, body: 'অন্য কাউকে বেছে নিন', href: `/choose/${p.id}` }); }),
    contact: (postId) => read((d) => { const p = postOf(d, postId), r = d.requests.find((x) => x.id === p.selectedRequestId); if (!r || (r.userId !== d.meId && p.donorId !== d.meId)) throw new ServiceError('not_allowed'); const o = userOf(d, p.donorId === d.meId ? r.userId : p.donorId); return { name: o.name, phone: o.phone ?? '', area: o.area }; }),
  },
  ai: {
    describe: async (photos) => {
      const d = await load(); await wait(2600);
      const key = photos.find((p) => p.startsWith('demo:') && AI[p.slice(5)])?.slice(5);
      if (d.settings.offline) throw new ServiceError('offline');
      if (d.settings.ai === 'busy' || !key) throw new ServiceError('ai_busy');
      const out = AI[key], extra = photos.includes('demo:laptop2') && key === 'laptop1' ? ['চার্জার'] : [];
      return { ...out, included: [...out.included, ...extra], description: extra.length ? `${out.description} সাথে চার্জার আছে।` : out.description };
    },
    rewrite: async (text, how) => {
      const d = await load(); await wait(700);
      if (d.settings.ai === 'busy') throw new ServiceError('ai_busy');
      const s = text.split('।').map((x) => x.trim()).filter(Boolean);
      if (how === 'shorter') return s.length > 1 ? `${s.slice(0, -1).join('। ')}।` : text;
      if (how === 'longer') return `${text.trim()} যার দরকার, তার কাজে লাগলে ভালো লাগবে।`;
      if (how === 'simpler') return text.replace('বাইরের দিকটা', 'দেখতে').replace('রঙের', '');
      return s.length > 1 ? `${[...s.slice(1), s[0]].join('। ')}।` : text;
    },
    fromVoice: async () => { await wait(1500); return { heard: 'eta amar chhele use korto, ekhon ar lage na, ektu dag ache kintu baki shob thik, porashona kore emon kauke dite chai', text: 'ছেলের ব্যবহার করা, এখন আর লাগে না। একটু দাগ আছে, বাকি সব ঠিক। পড়াশোনা করে এমন কাউকে দিতে চাই।' }; },
    summary: (postId) => read((d) => {
      const rs = d.requests.filter((r) => r.postId === postId && ['pending', 'not_selected'].includes(r.status));
      const study = rs.filter((r) => !r.aiFlag && r.reasons.some((x) => ['পড়াশোনা', 'অনলাইন ক্লাস'].includes(x))).length, work = rs.filter((r) => !r.aiFlag && r.reasons.includes('কাজের জন্য')).length, flag = rs.filter((r) => r.aiFlag).length;
      return [study && `${bn(study)} জন পড়াশোনার জন্য`, work && `${bn(work)} জন কাজের জন্য`].filter(Boolean).join(', ') + ' চেয়েছেন।' + (flag ? ` ${bn(flag)}টিতে AI-এর সন্দেহ আছে, সেটি সবার নিচে।` : '');
    }),
  },
  notices: {
    list: () => read((d) => d.notices.filter((n) => n.userId === d.meId)),
    unread: async () => { const d = await load(); return d.notices.filter((n) => n.userId === d.meId && !n.read).length; },
    markRead: (id) => write((d) => { d.notices.forEach((n) => { if (n.userId === d.meId && (!id || n.id === id)) n.read = true; }); }, 0),
    remind: () => write(() => undefined, 200),
  },
  safety: {
    report: (x) => write((d) => { const me = meOf(d); const target = x.targetUserId ?? d.posts.find((p) => p.id === x.postId)?.donorId; if (x.block && target) d.blocks.push([me.id, target]); notify(d, me.id, { icon: 'flag', title: 'রিপোর্ট পেয়েছি', body: 'আমরা দেখে এখানে জানাব', href: undefined }); }),
    block: (id) => write((d) => { const me = meOf(d); if (!d.blocks.some(([a, b]) => a === me.id && b === id)) d.blocks.push([me.id, id]); }),
    blocked: () => read((d) => d.blocks.filter(([a]) => a === d.meId).map(([, b]) => ({ id: b, name: userOf(d, b).name.split(' ')[0] }))),
    unblock: (id) => write((d) => { d.blocks = d.blocks.filter(([a, b]) => !(a === d.meId && b === id)); }),
    appeal: () => write(() => undefined),
  },
  demo: {
    settings: () => ({ ...(db ?? seed()).settings }),
    set: async (s) => { const d = await load(); Object.assign(d.settings, s); await save(); },
    role: async (r) => { const d = await load(); d.meId = r === 'guest' ? null : r === 'receiver' ? SABINA : RAHIM; await save(); },
    forward: async (h) => { const d = await load(); d.offset += h * HOUR; tick(d); await save(); },
    skipped: () => Math.round((db?.offset ?? 0) / HOUR),
    team: async (x) => {
      const d = await load(); let n = 0;
      for (const p of d.posts) if (p.status === 'held') { n++; const t = now();
        if (x === 'approve') Object.assign(p, { status: 'live', reviewNote: undefined, createdAt: t, selectOpensAt: t + DAY, expiresAt: t + 14 * DAY });
        else p.status = x === 'change' ? 'needs_change' : 'rejected';
        notify(d, p.donorId, x === 'approve' ? { icon: 'check', title: `${short(p)}: পোস্ট চালু হয়েছে`, body: 'এখন সবাই দেখতে পাচ্ছেন', href: `/post-status/${p.id}` } : { icon: 'info', title: x === 'change' ? `${short(p)}: একটু বদলাতে হবে` : `${short(p)}: প্রকাশ করা যায়নি`, body: 'কারণ দেখুন', href: `/post-status/${p.id}` }); }
      for (const r of d.requests) if (r.status === 'not_received') { const p = d.posts.find((k) => k.id === r.postId); if (p?.selectedRequestId === r.id) { n++; if (x === 'approve') complete(d, p, 'team'); else { r.status = 'cancelled'; refundLimit(d, r); Object.assign(p, { status: 'live', selectedRequestId: undefined, selectOpensAt: now() }); } } }
      await save(); return n;
    },
    suspend: async (on) => { const d = await load(); const u = d.users.find((k) => k.id === d.meId); if (u) u.suspended = on; await save(); },
    reset: async () => { const s = db?.settings; db = seed(); if (s) db.settings = { ...seed().settings }; await save(); },
  },
};
