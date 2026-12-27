import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Btn, Circle, H, P, Pick, Screen, T } from '@/components/ui';
import { services } from '@/services';
import { toast } from '@/state/toast';
import { useAction } from '@/state/useQuery';

const WHY = ['জিনিস নষ্ট হয়ে গেছে', 'অন্য কাউকে দিয়েছি', 'মত বদলেছি', 'অন্য কারণ'] as const;
export default function Cancel() {
  const { id } = useLocalSearchParams<{ id: string }>(), [why, setWhy] = useState<(typeof WHY)[number]>(), { busy, act } = useAction();
  return <Screen title="দান বাতিল" center cta={<><Btn kind="danger" busy={busy} disabled={!why} title="হ্যাঁ, বাতিল করুন" onPress={() => act(() => services.handover.cancel(id, why!), () => { toast('দান বাতিল হয়েছে, গ্রহীতাকে জানানো হয়েছে'); router.dismissTo('/home'); })} /><Btn kind="ghost" title="না, জিনিসটি দেব" onPress={() => router.back()} /></>}><Circle icon="x" tone="bad" /><H center>দানটি বাতিল করবেন?</H><P center>গ্রহীতাকে জানিয়ে দেওয়া হবে। তার সীমা থেকে কিছু কাটবে না।</P><T v="bodyStrong">কেন বাতিল করছেন?</T><Pick options={WHY} value={why} onChange={setWhy} /></Screen>;
}
