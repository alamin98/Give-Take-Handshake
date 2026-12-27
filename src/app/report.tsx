import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Btn, Check, H, Input, Note, Photo, Pick, Result, Screen, T } from '@/components/ui';
import { services } from '@/services';
import { toast } from '@/state/toast';
import { useAction } from '@/state/useQuery';

const WHY = ['টাকা চেয়েছেন', 'হুমকি বা ভয় দেখানো', 'খারাপ ব্যবহার', 'জিনিস মেলে না', 'বিক্রি করছেন', 'ভুল তথ্য', 'অন্য কিছু'] as const;
export default function Report() {
  const q = useLocalSearchParams<{ user?: string; name?: string; post?: string }>(); const [why, setWhy] = useState<(typeof WHY)[number]>(), [note, setNote] = useState(''), [shot, setShot] = useState<string>(), [block, setBlock] = useState(false), [sent, setSent] = useState(false), { busy, act } = useAction();
  const add = async () => { try { const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.5 }); if (!r.canceled) setShot(r.assets[0].uri); } catch { toast('গ্যালারি খোলা গেল না'); } };
  if (sent) return <Result icon="check" tone="ok" title="রিপোর্ট পেয়েছি" text={`আমরা দেখে নোটিফিকেশনে জানাব।${block ? ` ${q.name ?? 'এই ব্যক্তি'}কে ব্লকও করা হয়েছে।` : ''}`} cta={<Btn title="হোমে যান" onPress={() => router.dismissTo('/home')} />} />;
  return (
    <Screen title="রিপোর্ট" cta={<Btn busy={busy} disabled={!why} title="রিপোর্ট পাঠান" onPress={() => act(() => services.safety.report({ targetUserId: q.user, postId: q.post, reason: why!, note, block }), () => setSent(true))} />}>
      <H>কী সমস্যা হয়েছে?</H><Pick options={WHY} value={why} onChange={setWhy} />{why === 'হুমকি বা ভয় দেখানো' && <Note tone="bad">এখনই বিপদে থাকলে আগে ৯৯৯ নম্বরে ফোন করুন।</Note>}
      <T v="small">বিস্তারিত (ঐচ্ছিক)</T><Input multi value={note} onChangeText={setNote} placeholder="কী হয়েছিল লিখুন…" />{shot && <Photo src={shot} style={{ width: 96, height: 96, borderRadius: 12 }} />}<Btn kind="secondary" title={shot ? 'অন্য ছবি দিন' : 'স্ক্রিনশট দিন (ঐচ্ছিক)'} onPress={add} />
      {q.user && <Check on={block} onChange={setBlock}>{q.name ?? 'এই ব্যক্তি'}কে ব্লকও করুন</Check>}<Note>আপনার নাম অন্য পক্ষ দেখবে না। আমরা দেখে ব্যবস্থা নেব।</Note>
    </Screen>
  );
}
