/**
 * The only contract the screens know about. `live/` talks to the real server (server/),
 * `mock/` is the demo with made-up data. `services/index.ts` picks one.
 */
export type Category = 'laptop' | 'book' | 'furniture' | 'clothes' | 'other';
export type Condition = 'new' | 'good' | 'fair' | 'repair';
export type PhotoRef = string; // 'demo:laptop1' or a local/remote uri
export type IdStatus = 'none' | 'pending' | 'approved' | 'unreadable' | 'rejected';

export interface User {
  id: string; name: string; area: string; phone?: string; whatsapp?: boolean;
  idStatus: IdStatus; suspended?: boolean; given: number; noShows: number; blockedUntil?: number; admin?: boolean;
  received: { postId: string; category: Category; at: number }[];
}
export type PostStatus =
  | 'held'          // AI is unsure, a person will look
  | 'needs_change' | 'rejected' | 'live' | 'paused' | 'expired'
  | 'reserved'      // receiver chosen, not handed over yet
  | 'given'         // donor says given, waiting for the receiver
  | 'completed' | 'deleted';

export interface Post {
  id: string; donorId: string; donorName: string; donorGiven: number;
  title: string; category: Category; condition: Condition; description: string; included: string[];
  photos: PhotoRef[]; area: string; times: string[]; pickupDays: number;
  status: PostStatus; reviewNote?: string; createdAt: number; selectOpensAt: number; expiresAt: number;
  views: number; shares: number; requestCount: number; km?: number; // distance from the area being searched
  selectedRequestId?: string; pickupBy?: number; givenAt?: number; completedBy?: 'receiver' | 'timeout' | 'team'; thanks?: string;
}
export type RequestStatus =
  | 'pending' | 'selected' | 'given' | 'received' | 'not_received' | 'no_show_check' | 'no_show'
  | 'not_selected' | 'withdrawn' | 'cancelled';

export interface ItemRequest {
  id: string; postId: string; userId: string; forRelative: boolean; relation?: string; who: string; reasons: string[]; note: string;
  area: string; km: number; receivedBefore: number; createdAt: number; status: RequestStatus;
  aiFlag?: string; numberProblem?: string; name?: string; phone?: string; // name/phone only after selection
}
export interface Notice { id: string; userId: string; icon: 'gift' | 'clock' | 'check' | 'info' | 'phone' | 'flag'; title: string; body: string; at: number; read: boolean; href?: string }
export interface Limits { month: number; monthMax: number; pending: number; pendingMax: number; resetsAt: number; noShows: number; blockedUntil?: number; categoryUntil: Partial<Record<Category, number>> }
export type RequestGate = { ok: true } | { ok: false; why: 'login' | 'phone' | 'id' | 'id_pending' | 'own' | 'month' | 'category' | 'pending' | 'blocked' | 'exists' | 'closed'; until?: number };
export interface Draft { id?: string; photos: PhotoRef[]; title: string; category?: Category; condition?: Condition; description: string; included: string[]; answers: Record<string, string>; times: string[]; pickupDays: number; area: string; writtenBy: 'ai' | 'me' }
export interface AiDraft { title: string; category: Category; condition: Condition; description: string; included: string[]; questions: { id: string; q: string; options: string[] }[] }
export interface FeedQuery { text?: string; categories?: Category[]; conditions?: Condition[]; area?: string; maxKm?: number; sort?: 'near' | 'new' }
export class ServiceError extends Error { constructor(public code: 'offline' | 'ai_busy' | 'not_found' | 'not_allowed' | 'too_many' | 'cancelled' | 'server', msg?: string) { super(msg ?? code); } }

export interface Services {
  /** Called after any change so open screens can reload. Returns an unsubscribe function. */
  subscribe(fn: () => void): () => void;
  now(): number;
  auth: {
    me(): Promise<User | null>;
    /** Demo only: made-up accounts to pick from. */
    accounts?(): Promise<User[]>;
    signInWithGoogle(demoAccountId?: string): Promise<User>;
    signOut(): Promise<void>;
    savePhone(phone: string, whatsapp: boolean): Promise<void>;
    saveArea(area: string): Promise<void>;
    submitId(kind: 'student' | 'nid', photo: PhotoRef): Promise<void>;
    deleteAccount(): Promise<void>;
  };
  posts: {
    feed(q: FeedQuery): Promise<Post[]>;
    get(id: string): Promise<Post>;
    mine(): Promise<Post[]>;
    submit(d: Draft): Promise<Post>;
    setPaused(id: string, paused: boolean): Promise<void>;
    renew(id: string): Promise<void>;
    remove(id: string): Promise<void>;
    askPersonToReview(id: string): Promise<void>;
    countShare(id: string): Promise<void>;
  };
  requests: {
    gate(postId: string): Promise<RequestGate>;
    limits(): Promise<Limits>;
    send(postId: string, r: Pick<ItemRequest, 'forRelative' | 'relation' | 'who' | 'reasons' | 'note'>): Promise<ItemRequest>;
    get(id: string): Promise<ItemRequest>;
    mine(): Promise<(ItemRequest & { post: Post })[]>;
    mineFor(postId: string): Promise<ItemRequest | null>;
    forPost(postId: string): Promise<ItemRequest[]>;
    withdraw(id: string): Promise<void>;
  };
  handover: {
    select(requestId: string): Promise<void>;
    cancel(postId: string, reason: string): Promise<void>;
    reportNumber(requestId: string, reason: string): Promise<void>;
    fixNumber(requestId: string, phone?: string): Promise<void>;
    markGiven(postId: string): Promise<void>;
    undoGiven(postId: string): Promise<void>;
    confirmReceived(requestId: string, thanks: string): Promise<void>;
    notReceived(requestId: string, reason: string, note: string): Promise<void>;
    noShow(postId: string, next: 'choose' | 'repost'): Promise<void>;
    replyNoShow(requestId: string, answer: string, note: string): Promise<void>;
    giveUp(requestId: string): Promise<void>;
    contact(postId: string): Promise<{ name: string; phone: string; area: string; whatsapp?: boolean }>;
  };
  ai: {
    describe(photos: PhotoRef[]): Promise<AiDraft>;
    rewrite(text: string, how: 'shorter' | 'simpler' | 'longer' | 'again'): Promise<string>;
    /** Demo only for now. */
    fromVoice?(): Promise<{ heard: string; text: string }>;
    summary(postId: string): Promise<string>;
  };
  notices: { list(): Promise<Notice[]>; unread(): Promise<number>; markRead(id?: string): Promise<void>; remind(what: string): Promise<void> };
  safety: {
    report(x: { targetUserId?: string; postId?: string; reason: string; note: string; block: boolean }): Promise<void>;
    block(userId: string): Promise<void>;
    blocked(): Promise<{ id: string; name: string }[]>;
    unblock(userId: string): Promise<void>;
    appeal(what: string, text: string): Promise<void>;
  };
  /** For the team. The server refuses everyone else. */
  admin?: { queue(): Promise<AdminQueue>; decide(what: 'decideId' | 'decidePost' | 'decideDispute' | 'closeReport' | 'closeAppeal', x: object): Promise<void> };
  /** Prototype only. A real backend leaves this undefined and the demo menu disappears. */
  demo?: DemoService;
}
export interface AdminQueue {
  ids: { id: string; kind: 'student' | 'nid'; name: string; at: number; photo: string }[];
  posts: Post[];
  disputes: { id: string; reply: string | null; title: string; donor: string; donor_phone: string | null; receiver: string; receiver_phone: string | null }[];
  reports: { id: string; reason: string; note: string; target: string | null; suspended: boolean | null; title: string | null; total: number }[];
  appeals: { id: string; what: string; text: string; name: string; suspended: boolean }[];
}
export interface DemoSettings { ai: 'auto' | 'hold' | 'busy'; id: 'approve' | 'unreadable' | 'reject' | 'pending'; offline: boolean; slow: boolean }
export interface DemoService {
  settings(): DemoSettings; set(s: Partial<DemoSettings>): Promise<void>;
  role(r: 'guest' | 'receiver' | 'donor'): Promise<void>;
  forward(hours: number): Promise<void>; skipped(): number;
  team(decision: 'approve' | 'change' | 'reject'): Promise<number>;
  suspend(on: boolean): Promise<void>;
  reset(): Promise<void>;
}
