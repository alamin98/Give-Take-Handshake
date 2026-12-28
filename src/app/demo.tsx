import { useReducer } from 'react';
import { Redirect, router } from 'expo-router';
import { Btn, Card, Chips, Chip, Note, Pick, Screen, T } from '@/components/ui';
import { bn } from '@/lib/bn';
import { DemoSettings, services } from '@/services';
import { NO_FILTER, resetDraft, setFilter, setMode, showAllAgain } from '@/state/draft';
import { toast } from '@/state/toast';
import { useMe } from '@/state/useQuery';
import { color } from '@/theme/tokens';

/** Hidden menu: five quick taps on the title of the profile page. */
export default function Demo() {
  const d = services.demo, [, redraw] = useReducer((x: number) => x + 1, 0), { data: me } = useMe();
  if (!d) return <Redirect href="/home" />;
  const st = d.settings(), role = me === null ? 'guest' : me?.id === 'u-sabina' ? 'receiver' : me?.id === 'u-rahim' ? 'donor' : undefined;
  const set = async (x: Partial<DemoSettings>) => { await d.set(x); redraw(); };
  const team = async (x: 'approve' | 'change' | 'reject') => { const n = await d.team(x); toast(n ? `${bn(n)}টিতে সিদ্ধান্ত দেওয়া হয়েছে` : 'এখন আটকে থাকা কিছু নেই'); };
  return (
    <Screen title="ডেমো মেনু" onBack={() => router.dismissTo('/home')}>
      <Card><T v="h3">কে হিসেবে দেখবেন?</T><Pick options={[{ id: 'guest', label: 'গেস্ট' }, { id: 'receiver', label: 'গ্রহীতা (সাবিনা)' }, { id: 'donor', label: 'দাতা (রহিম)' }]} value={role} onChange={async (r) => { await d.role(r as 'guest' | 'receiver' | 'donor'); setMode(r === 'donor' ? 'give' : 'want'); toast('বদলানো হয়েছে'); router.dismissTo('/home'); }} /></Card>
      <Card><T v="h3">সময় এগিয়ে দিন</T><T v="small" c={color.text2}>এখন {bn(d.skipped())} ঘণ্টা এগিয়ে আছে। ২৪ ঘণ্টা আর ৩ দিনের নিয়ম দেখতে কাজে লাগে।</T><Chips>{([['২ ঘণ্টা', 2], ['১ দিন', 24], ['৩ দিন', 73], ['৫ দিন', 121], ['১৫ দিন', 360]] as const).map(([l, h]) => <Chip key={l} icon="clock" label={l} onPress={async () => { await d.forward(h); redraw(); toast(`${l} এগিয়েছে`); }} />)}</Chips></Card>
      <Card><T v="h3">AI কী করবে?</T><Pick options={[{ id: 'auto', label: 'স্বাভাবিক' }, { id: 'hold', label: 'পোস্ট আটকে রাখবে' }, { id: 'busy', label: 'ব্যস্ত' }]} value={st.ai} onChange={(v) => set({ ai: v as DemoSettings['ai'] })} /><T v="small">আইডি যাচাইয়ের ফল</T><Pick options={[{ id: 'approve', label: 'সফল' }, { id: 'unreadable', label: 'ঝাপসা' }, { id: 'reject', label: 'মেলেনি' }, { id: 'pending', label: 'অপেক্ষায়' }]} value={st.id} onChange={(v) => set({ id: v as DemoSettings['id'] })} /></Card>
      <Card><T v="h3">আমাদের সিদ্ধান্ত</T><T v="small" c={color.text2}>আটকে থাকা পোস্ট আর “পাইনি” অভিযোগে। পরে এটা অ্যাডমিন প্যানেলে হবে।</T><Chips><Chip icon="check" label="ঠিক আছে" onPress={() => team('approve')} /><Chip icon="info" label="বদলাতে বলুন" onPress={() => team('change')} /><Chip icon="x" label="বাতিল" onPress={() => team('reject')} /></Chips></Card>
      <Card><T v="h3">অবস্থা</T><Chips><Chip label="ইন্টারনেট নেই" on={st.offline} onPress={() => set({ offline: !st.offline })} /><Chip label="ধীর নেট" on={st.slow} onPress={() => set({ slow: !st.slow })} />{me && <Chip label="অ্যাকাউন্ট স্থগিত" on={!!me.suspended} onPress={() => d.suspend(!me.suspended)} />}</Chips></Card>
      <Btn kind="danger" title="সব ডেমো তথ্য আগের মতো করুন" onPress={async () => { await d.reset(); resetDraft(); setFilter(NO_FILTER); setMode('want'); showAllAgain(); toast('আগের মতো করা হয়েছে'); router.dismissTo('/home'); }} /><Note tone="off">এই মেনু শুধু ডেমোতে থাকে। আসল অ্যাপে থাকবে না।</Note>
    </Screen>
  );
}
