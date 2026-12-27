import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Btn, H, Input, Note, P, Pick, Screen } from '@/components/ui';
import { services } from '@/services';
import { toast } from '@/state/toast';
import { useAction } from '@/state/useQuery';

const A = ['সময় বদলেছিলাম', 'আমি গিয়েছিলাম', 'যেতে পারিনি'] as const;
export default function NoShowReply() {
  const { id } = useLocalSearchParams<{ id: string }>(); const [a, setA] = useState<(typeof A)[number]>(), [note, setNote] = useState(''), { busy, act } = useAction();
  return (
    <Screen title="আপনার উত্তর" cta={<Btn busy={busy} disabled={!a} title="উত্তর পাঠান" onPress={() => act(() => services.handover.replyNoShow(id, a!, note), () => { toast('উত্তর পেয়েছি, দেখে জানাব'); router.dismissTo('/requests'); })} />}>
      <H>আপনি কি নিতে যাননি?</H><P>দাতা জানিয়েছেন আপনি আসেননি। ২৪ ঘণ্টার মধ্যে আপনার কথা জানান।</P><Pick options={A} value={a} onChange={setA} /><Input multi value={note} onChangeText={setNote} placeholder="কী হয়েছিল লিখুন…" /><Note>দুইবার না গেলে ৩০ দিন অনুরোধ বন্ধ থাকে। আপনার উত্তর দেখে তবেই গোনা হবে।</Note>
    </Screen>
  );
}
