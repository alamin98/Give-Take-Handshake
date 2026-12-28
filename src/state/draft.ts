import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import type { AiDraft, Draft, Post } from '@/services';

/** The post being written. Kept in memory while the user moves between steps. */
const blank = (): Draft => ({ photos: [], title: '', description: '', included: [], answers: {}, times: ['বিকেল'], pickupDays: 7, area: 'মিরপুর ১০, ঢাকা', writtenBy: 'me' });
let draft = blank();
let questions: AiDraft['questions'] = [];
const subs = new Set<() => void>();
const emit = () => subs.forEach((s) => s());
export const setDraft = (x: Partial<Draft>) => { draft = { ...draft, ...x }; emit(); };
export const setQuestions = (q: AiDraft['questions']) => { questions = q; emit(); };
export const resetDraft = (x?: Partial<Draft>) => { draft = { ...blank(), ...x }; questions = []; emit(); };
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useDraft = () => useSyncExternalStore(sub, () => draft, () => draft);
export const useQuestions = () => useSyncExternalStore(sub, () => questions, () => questions);

/** What the feed is filtered by; shared by home and the filter sheet. */
export interface Filter { area: string; maxKm: number; sort: 'near' | 'new'; categories: string[]; conditions: string[] }
export const NO_FILTER: Filter = { area: 'মিরপুর ১০', maxKm: 5, sort: 'near', categories: [], conditions: [] };
export type Mode = 'want' | 'give';
let filter = NO_FILTER, mode: Mode = 'want', hidden: string[] = [];

/** Kept on this phone: donor or receiver, the area, and which home messages were closed. */
const PREFS = 'handshake-prefs';
const save = () => { AsyncStorage.setItem(PREFS, JSON.stringify({ mode, area: filter.area, hidden: hidden.slice(-60) })).catch(() => {}); };
export async function loadPrefs() {
  try { const p = JSON.parse((await AsyncStorage.getItem(PREFS)) ?? '{}'); if (p.mode === 'give') mode = 'give'; if (typeof p.area === 'string') filter = { ...filter, area: p.area }; if (Array.isArray(p.hidden)) hidden = p.hidden; emit(); } catch { /* first run */ }
}
export const setFilter = (x: Partial<Filter>) => { filter = { ...filter, ...x }; if (x.area) save(); emit(); };
export const useFilter = () => useSyncExternalStore(sub, () => filter, () => filter);
export const setMode = (m: Mode) => { mode = m; save(); emit(); };
export const useMode = () => useSyncExternalStore(sub, () => mode, () => mode);
export const hide = (key: string) => { hidden = [...hidden, key]; save(); emit(); };
export const showAllAgain = () => { hidden = []; save(); emit(); };
export const useHidden = () => useSyncExternalStore(sub, () => hidden, () => hidden);

/** Opens an existing post in the editor. */
export const editPost = (p: Post, to = '/post/write') => { resetDraft({ id: p.id, photos: p.photos, title: p.title, category: p.category, condition: p.condition, description: p.description, included: p.included, times: p.times, pickupDays: p.pickupDays, area: p.area }); router.push(to); };
