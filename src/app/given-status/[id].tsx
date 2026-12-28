import { router, useLocalSearchParams } from 'expo-router';
import { Btn, Card, Loading, Note, Problem, Result, Row, T } from '@/components/ui';
import { bn, dateBn, HOUR, ofBn, timeBn } from '@/lib/bn';
import { theItem } from '@/lib/labels';
import { services } from '@/services';
import { resetDraft } from '@/state/draft';
import { toast } from '@/state/toast';
import { useAction, useMe, useQuery } from '@/state/useQuery';

/** D9.4 waiting, D12 received, D12.2 completed without an answer, and "not received". */
export default function GivenStatus() {
  const { id } = useLocalSearchParams<{ id: string }>(), { data: me } = useMe(), { busy, act } = useAction();
  const { data, error, loading, retry } = useQuery(async () => { const p = await services.posts.get(id); return { p, r: await services.requests.get(p.selectedRequestId!), who: await services.handover.contact(id) }; }, [id]);
  if (loading) return <Loading />;
  if (!data) return <Problem error={error} retry={retry} />;
  const { p, r, who } = data, first = who.name.split(' ')[0], home = () => router.dismissTo('/home');
  if (p.status === 'completed') return (
    <Result icon="heart" tone="ok" title={p.completedBy === 'receiver' ? `${theItem(p.title)} নতুন হাতে পৌঁছেছে!` : 'দান সম্পন্ন হয়েছে'} text={p.completedBy === 'receiver' ? `${first} পেয়েছেন বলে নিশ্চিত করেছেন।` : p.completedBy === 'team' ? 'দুই পক্ষের কথা মিলিয়ে সম্পন্ন করা হয়েছে।' : `আপনি দিয়েছেন বলে জানিয়েছেন। ${first} ৩ দিনে আপত্তি করেননি।`} cta={<><Btn title="আরেকটি জিনিস দিন" onPress={() => { resetDraft(); home(); router.push('/post/new'); }} /><Btn kind="ghost" title="হোমে ফিরে যান" onPress={home} /></>}>
      {p.thanks && <Card><Row icon="heart" title={`${first} লিখেছেন`} sub={`“${p.thanks}”`} /></Card>}{me && <T v="bodyStrong" center>আপনি এ পর্যন্ত {bn(me.given)}টি জিনিস দিয়েছেন</T>}
    </Result>);
  if (r.status === 'not_received') return <Result icon="info" tone="warn" title={`${first} বলছেন পাননি`} text="আমরা দুই পক্ষের কথা শুনে ২ দিনের মধ্যে জানাব। এখনই আপনার দোষ ধরা হচ্ছে না।" cta={<><Btn title="আমার কথা জানাই" onPress={() => router.push('/appeal?what=given')} /><Btn kind="ghost" title="হোমে ফিরে যান" onPress={home} /></>} />;
  const undo = services.now() < (p.givenAt ?? 0) + HOUR;
  return (
    <Result icon="clock" title="দিয়েছেন বলে জানিয়েছেন" text={`${first} এখনো নিশ্চিত করেননি। আপনার আর কিছু করার নেই।`} cta={<><Btn title="হোমে ফিরে যান" onPress={home} />{undo && <Btn kind="ghost" busy={busy} title="ভুলে চেপেছি, ফেরান" onPress={() => act(() => services.handover.undoGiven(id), () => { toast('ফেরানো হয়েছে'); router.replace(`/handover/${id}`); })} />}</>}>
      <Card><Row icon="check" tone="ok" title="আপনি দিয়েছেন" sub={p.givenAt ? `${dateBn(p.givenAt)}, ${timeBn(p.givenAt)}` : ''} /><Row icon="clock" tone="info" title={`${ofBn(first)} উত্তরের অপেক্ষা`.replace(/([ািীুূেো])ের/, '$1র')} sub="৩ দিন পর নিজে থেকেই সম্পন্ন হবে" /></Card>{!undo && <Note tone="off">১ ঘণ্টা পার হয়েছে, এখন আর ফেরানো যাবে না।</Note>}
    </Result>
  );
}
