import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Btn, H, Input, Loading, Note, P, Pick, Problem, Screen, T } from '@/components/ui';
import { theItem } from '@/lib/labels';
import { services } from '@/services';
import { useAction, useQuery } from '@/state/useQuery';

const THANKS = ['অনেক ধন্যবাদ', 'খুব কাজে লাগবে', 'দোয়া রইল'] as const;
export default function Received() {
  const { id } = useLocalSearchParams<{ id: string }>(); const [t, setT] = useState<string[]>([]), [note, setNote] = useState(''), { busy, act } = useAction();
  const { data, error, loading, retry } = useQuery(async () => { const r = await services.requests.get(id); return { r, post: await services.posts.get(r.postId) }; }, [id]);
  if (loading) return <Loading title="পেয়েছি" />;
  if (!data) return <Problem error={error} retry={retry} />;
  const { r, post } = data;
  if (r.status === 'received' && !busy) return <Screen title="পেয়েছি" cta={<Btn title="হোমে যান" onPress={() => router.dismissTo('/home')} />}><Note tone="ok">আপনি আগেই জানিয়েছেন। দান সম্পন্ন হয়েছে।</Note></Screen>;
  return (
    <Screen title="পেয়েছি" cta={<View style={{ flexDirection: 'row', gap: 8 }}><Btn kind="ghost" title={r.status === 'given' ? 'পাইনি' : 'এখনো পাইনি'} onPress={() => (r.status === 'given' ? router.push(`/not-received/${id}`) : router.back())} style={{ flex: 1 }} /><Btn busy={busy} title="হ্যাঁ, পেয়েছি" onPress={() => act(() => services.handover.confirmReceived(id, [t.join(', '), note.trim()].filter(Boolean).join('। ')), () => router.replace(`/done/${id}`))} style={{ flex: 1.4 }} /></View>}>
      <H>{theItem(post.title)} হাতে পেয়েছেন?</H><P>{r.status === 'given' ? `${post.donorName} বলেছেন তিনি দিয়ে দিয়েছেন। ৩ দিনে উত্তর না দিলে দান সম্পন্ন ধরা হবে।` : 'জিনিস হাতে নেওয়ার পরেই চাপুন।'}</P>
      <T v="small">{post.donorName}কে ধন্যবাদ জানান (ঐচ্ছিক)</T><Pick options={THANKS} value={t as (typeof THANKS)[number][]} onChange={(v) => setT(t.includes(v) ? t.filter((x) => x !== v) : [...t, v])} />
      <Input multi maxLength={120} value={note} onChangeText={setNote} placeholder="নিজের ভাষায় এক লাইন লিখুন…" /><Note>সীমা বাছাইয়ের সময়ই গোনা হয়েছে। এখানে নতুন করে কিছু কাটবে না।</Note>
    </Screen>
  );
}
