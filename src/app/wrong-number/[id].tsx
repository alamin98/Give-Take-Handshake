import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Btn, Card, H, Num, P, Pick, Screen, T } from '@/components/ui';
import { services } from '@/services';
import { toast } from '@/state/toast';
import { useAction } from '@/state/useQuery';

const WHY = ['নম্বর ভুল', 'ফোন বন্ধ', 'ধরছেন না'] as const;
export default function WrongNumber() {
  const { id } = useLocalSearchParams<{ id: string }>(); const [why, setWhy] = useState<(typeof WHY)[number]>('নম্বর ভুল'), { busy, act } = useAction();
  return (
    <Screen title="হস্তান্তর" cta={<><Btn busy={busy} title="তাকে জানান" onPress={() => act(async () => { const p = await services.posts.get(id); await services.handover.reportNumber(p.selectedRequestId!, why); }, () => { toast('তাকে জানানো হয়েছে'); router.back(); })} /><Btn kind="ghost" title="আবার ফোন করি" onPress={() => router.back()} /></>}>
      <H>ফোনে পাচ্ছেন না?</H><P>আমরা অ্যাপে তাকে নম্বর ঠিক করতে বলব। আপনাকে কিছু করতে হবে না।</P><T v="small">কী হয়েছে?</T><Pick options={WHY} value={why} onChange={setWhy} />
      <Card><Num n="১">তিনি এখনই নোটিফিকেশন পাবেন</Num><Num n="২">নম্বর ঠিক করলে আপনি নতুন নম্বর দেখবেন</Num><Num n="৩">৩ দিনেও না এলে অন্য কাউকে বেছে নিতে পারবেন</Num></Card>
    </Screen>
  );
}
