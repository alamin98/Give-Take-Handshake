import { useCallback, useEffect, useRef, useState } from 'react';
import { ServiceError, services, User } from '@/services';

/** Loads data, keeps old data while refreshing, reloads after any service change. */
export function useQuery<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<ServiceError>();
  const [loading, setLoading] = useState(true);
  const run = useRef(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(async () => {
    const id = ++run.current;
    try { const v = await fn(); if (id === run.current) { setData(v); setError(undefined); } }
    catch (e) { if (id === run.current) setError(e instanceof ServiceError ? e : new ServiceError('not_found')); }
    finally { if (id === run.current) setLoading(false); }
  }, deps);
  useEffect(() => { void load(); return services.subscribe(() => void load()); }, [load]);
  const retry = useCallback(() => { setLoading(true); setError(undefined); void load(); }, [load]);
  return { data, error, loading: loading && data === undefined, busy: loading, retry };
}
const WHY: Record<string, string> = { receiver_limit: 'তিনি এর মধ্যে অন্য জিনিস পেয়েছেন। অন্য কাউকে বেছে নিন।', phone: 'লেখায় ফোন নম্বর দেবেন না।', same_card: 'এই কার্ড দিয়ে আগেই একজন যাচাই হয়েছেন।', number: 'কার্ডের নম্বর লিখুন।', photo: 'ছবিটা নেওয়া গেল না। অন্য ছবি দিন।' };
/** Words for a failed action. Empty when the person cancelled it. */
export function errorText(e: unknown) {
  if (!(e instanceof ServiceError)) return 'এখন করা গেল না। আবার চেষ্টা করুন।';
  if (e.code === 'cancelled') return '';
  return e.code === 'offline' ? 'ইন্টারনেট নেই। আবার চেষ্টা করুন।' : e.code === 'too_many' ? 'অল্প সময়ে অনেকবার হয়েছে। একটু পরে চেষ্টা করুন।' : WHY[e.message] ?? 'এখন করা গেল না। আবার চেষ্টা করুন।';
}
export const useMe = () => useQuery<User | null>(() => services.auth.me());

/** Runs a change, shows a friendly message if it fails, blocks double taps. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const act = useCallback(async (fn: () => Promise<unknown>, after?: () => void) => {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try { await fn(); after?.(); }
    catch (e) { const { toast } = await import('./toast'); const t = errorText(e); if (t) toast(t); }
    finally { lock.current = false; setBusy(false); }
  }, []);
  return { busy, act };
}
