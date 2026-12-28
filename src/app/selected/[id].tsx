import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { reach, Contact, SAFE } from '@/components/Contact';
import { Btn, Card, H, Loading, Note, P, Problem, Row, Screen, Sheet } from '@/components/ui';
import { bn, dateBn, dayBn } from '@/lib/bn';
import { theItem } from '@/lib/labels';
import { services } from '@/services';
import { toast } from '@/state/toast';
import { useAction, useQuery } from '@/state/useQuery';

/** S1, the receiver was chosen. */
export default function Selected() {
  const { id } = useLocalSearchParams<{ id: string }>(); const [quit, setQuit] = useState(false), { busy, act } = useAction();
  const { data, error, loading, retry } = useQuery(async () => { const r = await services.requests.get(id), post = await services.posts.get(r.postId); return { r, post, who: ['selected', 'given'].includes(r.status) ? await services.handover.contact(r.postId) : null }; }, [id]);
  if (loading) return <Loading title="আপনি বাছাই হয়েছেন" />;
  if (!data) return <Problem error={error} retry={retry} />;
  const { r, post, who } = data;
  if (!who) return <Problem retry={retry} />;
  const first = who.name.split(' ')[0];
  return (
    <Screen title="আপনি বাছাই হয়েছেন" cta={<View style={{ flexDirection: 'row', gap: 8 }}><Btn kind="ghost" title="নিতে পারব না" onPress={() => setQuit(true)} style={{ flex: 1, paddingHorizontal: 4 }} /><Btn title="জিনিস পেয়েছি" onPress={() => router.push(`/received/${id}`)} style={{ flex: 1.3 }} /></View>}>
      <Note tone="ok">অভিনন্দন! দাতা {first} আপনাকে {theItem(post.title)} দিচ্ছেন।</Note>
      {r.numberProblem && <Note tone="warn" icon="phone">দাতা আপনাকে ফোনে পাচ্ছেন না। নিচের “নম্বর ঠিক করুন” চাপুন।</Note>}
      <Contact name={first} sub={`দাতা · ${post.area}`} phone={who.phone} onMessage={() => reach(who.whatsapp ? 'whatsapp' : 'sms', who.phone, `আসসালামু আলাইকুম, Handshake-এ ${theItem(post.title)} নিয়ে কথা বলতে চাই।`)} onWrong={() => act(() => services.handover.reportNumber(id, 'নম্বর ভুল'), () => toast('দাতাকে নম্বর মিলিয়ে নিতে বলা হয়েছে'))} report={`/report?user=${post.donorId}&name=${first}&post=${post.id}`} />
      {r.numberProblem && <Btn kind="secondary" title="নম্বর ঠিক করুন" onPress={() => router.push(`/fix-phone/${id}`)} />}
      <Card><Row icon="clock" title={`${dateBn(post.pickupBy!)}, ${dayBn(post.pickupBy!)}`} sub={`এর মধ্যে নিজে গিয়ে নিন · সুবিধা: ${post.times.join(', ')}`} /><Row icon="pin" title={post.area} sub="দেখা করার জায়গা ফোনে ঠিক করুন" /></Card>
      <Note tone="warn">{SAFE} একা না গিয়ে কাউকে সাথে নিন।</Note>
      <Sheet open={quit} onClose={() => setQuit(false)}><H>নিতে পারবেন না?</H><P>আগে জানালে কোনো সমস্যা নেই। জিনিসটি অন্য কেউ পাবেন, আর আপনার মাসের সীমা ফেরত আসবে।</P><Btn kind="danger" busy={busy} title="হ্যাঁ, নিতে পারব না" onPress={() => act(() => services.handover.giveUp(id), () => { setQuit(false); toast('দাতাকে জানানো হয়েছে, সীমা ফেরত এসেছে'); router.dismissTo('/requests'); })} /><Btn kind="ghost" title={`না, ${bn(post.pickupDays)} দিনের মধ্যে যাব`} onPress={() => setQuit(false)} /></Sheet>
    </Screen>
  );
}
