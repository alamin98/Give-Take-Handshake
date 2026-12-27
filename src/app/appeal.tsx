import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Btn, H, Input, Note, P, Screen } from '@/components/ui';
import { services } from '@/services';
import { toast } from '@/state/toast';
import { useAction } from '@/state/useQuery';

const T: Record<string, string> = { suspended: 'কেন অ্যাকাউন্ট ফেরত পাওয়া উচিত?', id: 'আইডি নিয়ে কী ভুল হয়েছে?', post: 'পোস্টটি কেন ঠিক আছে?', block: 'কেন যেতে পারেননি?', given: 'কবে, কোথায় দিয়েছেন?', other: 'কী জানতে চান?' };
export default function Appeal() {
  const { what = 'post' } = useLocalSearchParams<{ what?: string }>(), [t, setT] = useState(''), { busy, act } = useAction();
  return <Screen title="আমাদের জানান" cta={<Btn busy={busy} disabled={t.trim().length < 5} title="পাঠান" onPress={() => act(() => services.safety.appeal(what, t), () => { toast('পেয়েছি, আরেকজন দেখে জানাবেন'); router.dismissTo('/home'); })} />}><H>{T[what] ?? T.post}</H><P>নিজের ভাষায় লিখুন। প্রথমবার যিনি দেখেছেন, তিনি নন, অন্য একজন দেখবেন।</P><Input multi value={t} onChangeText={setT} placeholder="এখানে লিখুন…" /><Note>সাধারণত ২ দিনের মধ্যে নোটিফিকেশনে উত্তর পাবেন।</Note></Screen>;
}
