import { useState } from 'react';
import { Pressable } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Btn, Card, Circle, H, Loading, Note, P, Screen, T } from '@/components/ui';
import { services } from '@/services';
import { toast } from '@/state/toast';
import { useAction, useQuery } from '@/state/useQuery';
import { color } from '@/theme/tokens';

export default function NoShow() {
  const { id } = useLocalSearchParams<{ id: string }>(), { data } = useQuery(() => services.handover.contact(id), [id]), [next, setNext] = useState<'choose' | 'repost'>('choose'), { busy, act } = useAction();
  if (!data) return <Loading title="হস্তান্তর" />;
  const first = data.name.split(' ')[0];
  return (
    <Screen title="হস্তান্তর" center cta={<><Btn busy={busy} title="হ্যাঁ, আসেননি" onPress={() => act(() => services.handover.noShow(id, next), () => { toast('তাকে জিজ্ঞেস করা হয়েছে'); router.dismissTo('/home'); if (next === 'choose') router.push(`/choose/${id}`); })} /><Btn kind="ghost" title="আরেকটু অপেক্ষা করব" onPress={() => router.back()} /></>}>
      <Circle icon="clock" tone="warn" /><H center>{first} আসেননি?</H><P center>{first}কে জিজ্ঞেস করা হবে, তিনি ২৪ ঘণ্টা সময় পাবেন। আপনি এখনই অন্য কাউকে দিতে পারবেন।</P>
      {([['choose', 'আগের কাউকে বেছে নেব', 'যাদের এখনো দরকার, তাদের দেখাবে'], ['repost', 'পোস্টটি আবার চালু করব', 'নতুন করে অনুরোধ আসবে']] as const).map(([k, a, b]) => <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: next === k }} aria-checked={next === k} onPress={() => setNext(k)} style={{ alignSelf: 'stretch' }}><Card style={[{ gap: 0 }, next === k && { borderColor: color.brandStrong, borderWidth: 2, backgroundColor: color.brandSubtle }]}><T v="bodyStrong">{a}</T><T v="small" c={color.text2}>{b}</T></Card></Pressable>)}
      <Note>{first} না মানলে আমরা দেখব। তার আগে কোনো শাস্তি হয় না।</Note>
    </Screen>
  );
}
