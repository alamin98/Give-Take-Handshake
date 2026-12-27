import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Btn, H, Input, Note, P, Pick, Screen, T } from '@/components/ui';
import { services } from '@/services';
import { toast } from '@/state/toast';
import { useAction } from '@/state/useQuery';

const WHY = ['এখনো দেখা হয়নি', 'দাতা আসেননি', 'অন্য জিনিস দিয়েছেন', 'টাকা চেয়েছেন'] as const;
export default function NotReceived() {
  const { id } = useLocalSearchParams<{ id: string }>(); const [why, setWhy] = useState<(typeof WHY)[number]>(), [note, setNote] = useState(''), { busy, act } = useAction();
  return (
    <Screen title="পাইনি" cta={<><Btn busy={busy} disabled={!why} title="জানিয়ে দিন" onPress={() => act(() => services.handover.notReceived(id, why!, note), () => { toast('আমরা দেখে জানাব'); router.dismissTo('/requests'); })} /><Btn kind="ghost" title="ভুল হয়েছে, পেয়েছি" onPress={() => router.back()} /></>}>
      <H>কী হয়েছে?</H><P>আমরা দুই পক্ষের কথা শুনব। সাধারণত ২ দিন লাগে।</P><Pick options={WHY} value={why} onChange={setWhy} /><T v="small">বিস্তারিত (ঐচ্ছিক)</T><Input multi value={note} onChangeText={setNote} placeholder="কী হয়েছিল লিখুন…" /><Note tone="ok">না পেলে আপনার মাসের সীমা ফেরত পাবেন।</Note>
    </Screen>
  );
}
