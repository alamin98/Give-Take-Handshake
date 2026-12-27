import { router, useLocalSearchParams } from 'expo-router';
import { Btn, Card, H, Loading, Note, P, Row, Screen } from '@/components/ui';
import { theItem } from '@/lib/labels';
import { services } from '@/services';
import { useAction, useQuery } from '@/state/useQuery';

export default function Given() {
  const { id } = useLocalSearchParams<{ id: string }>(), { data } = useQuery(async () => ({ p: await services.posts.get(id), who: await services.handover.contact(id) }), [id]), { busy, act } = useAction();
  if (!data) return <Loading title="হস্তান্তর" />;
  const first = data.who.name.split(' ')[0];
  return (
    <Screen title="হস্তান্তর" cta={<><Btn busy={busy} title="হ্যাঁ, দিয়েছি" onPress={() => act(() => services.handover.markGiven(id), () => { router.dismissTo('/home'); router.push(`/given-status/${id}`); })} /><Btn kind="ghost" title="এখনো দিইনি" onPress={() => router.back()} /></>}>
      <H>{theItem(data.p.title)} {first}কে দিয়েছেন?</H><P>হাতে দেওয়ার পরেই চাপুন। ভুল হলে ১ ঘণ্টার মধ্যে ফেরানো যাবে।</P>
      <Card><Row icon="bell" tone="info" title={`${first}কে জিজ্ঞেস করা হবে`} sub="তিনি “পেয়েছি” বা “পাইনি” জানাবেন।" /><Row icon="clock" tone="off" title="৩ দিনে উত্তর না এলে" sub="দান নিজে থেকেই সম্পন্ন ধরা হবে।" /></Card>
      {data.p.category === 'laptop' && <Note tone="warn">ল্যাপটপ দেওয়ার আগে নিজের ছবি, ফাইল আর অ্যাকাউন্ট মুছে নিন।</Note>}
    </Screen>
  );
}
