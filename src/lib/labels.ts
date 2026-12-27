import type { Category, Condition } from '@/services';
import type { IconName } from '@/components/Icon';
export const CATEGORIES: { id: Category; label: string; icon: IconName }[] = [
  { id: 'laptop', label: 'ল্যাপটপ', icon: 'laptop' }, { id: 'book', label: 'বই', icon: 'book' }, { id: 'furniture', label: 'আসবাব', icon: 'sofa' }, { id: 'clothes', label: 'কাপড়', icon: 'shirt' }, { id: 'other', label: 'অন্যান্য', icon: 'box' },
];
export const CONDITIONS: { id: Condition; label: string; tag: string }[] = [
  { id: 'new', label: 'নতুনের মতো', tag: 'নতুনের মতো' }, { id: 'good', label: 'ভালো', tag: 'ভালো অবস্থা' }, { id: 'fair', label: 'চলনসই', tag: 'চলনসই' }, { id: 'repair', label: 'মেরামত লাগবে', tag: 'মেরামত লাগবে' },
];
export const catOf = (c: Category) => CATEGORIES.find((x) => x.id === c)!;
export const condOf = (c: Condition) => CONDITIONS.find((x) => x.id === c)!;
export const AREAS = ['মিরপুর', 'পল্লবী', 'কাফরুল'];
/** "ল্যাপটপ · Dell" -> "ল্যাপটপ" for use inside sentences. */
export const shortTitle = (t: string) => t.split(' · ')[0];
export const theItem = (t: string) => `${shortTitle(t).replace(/ \(.*\)$/, '')}টি`;
