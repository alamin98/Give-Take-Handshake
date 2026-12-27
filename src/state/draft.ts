import { useSyncExternalStore } from 'react';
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
export interface Filter { area: string; nearby: boolean; categories: string[]; conditions: string[] }
export const NO_FILTER: Filter = { area: 'মিরপুর', nearby: true, categories: [], conditions: [] };
let filter = NO_FILTER;
export const setFilter = (x: Partial<Filter>) => { filter = { ...filter, ...x }; emit(); };
export const useFilter = () => useSyncExternalStore(sub, () => filter, () => filter);
let mode: 'want' | 'give' = 'want';
export const setMode = (m: 'want' | 'give') => { mode = m; emit(); };
export const useMode = () => useSyncExternalStore(sub, () => mode, () => mode);

/** Opens an existing post in the editor. */
export const editPost = (p: Post, to = '/post/write') => { resetDraft({ id: p.id, photos: p.photos, title: p.title, category: p.category, condition: p.condition, description: p.description, included: p.included, times: p.times, pickupDays: p.pickupDays, area: p.area }); router.push(to); };
