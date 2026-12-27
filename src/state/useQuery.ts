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
export const useMe = () => useQuery<User | null>(() => services.auth.me());

/** Runs a change, shows a friendly message if it fails, blocks double taps. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const act = useCallback(async (fn: () => Promise<unknown>, after?: () => void) => {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try { await fn(); after?.(); }
    catch (e) { const { toast } = await import('./toast'); toast(e instanceof ServiceError && e.code === 'offline' ? 'ইন্টারনেট নেই। আবার চেষ্টা করুন।' : 'এখন করা গেল না। আবার চেষ্টা করুন।'); }
    finally { lock.current = false; setBusy(false); }
  }, []);
  return { busy, act };
}
