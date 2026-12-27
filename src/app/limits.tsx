import { router, useLocalSearchParams } from 'expo-router';
import { Btn, Card, Loading, Note, Problem, Row, Screen, T } from '@/components/ui';
import { bn, dateBn } from '@/lib/bn';
import { catOf } from '@/lib/labels';
import { Category, services } from '@/services';
import { toast } from '@/state/toast';
import { useQuery } from '@/state/useQuery';
import { color } from '@/theme/tokens';

/** P2 my limits, plus R10 to R10.3 when it opens because a limit was reached. */
export default function LimitsPage() {
  const { why } = useLocalSearchParams<{ why?: string }>();
  const { data: l, error, loading, retry } = useQuery(async () => ({ ...(await services.requests.limits()), waiting: (await services.requests.mine()).filter((r) => r.status === 'pending') }));
  if (loading) return <Loading title="আমার সীমা" />;
  if (!l) return <Problem title="আমার সীমা" error={error} retry={retry} />;
  const cats = Object.entries(l.categoryUntil) as [Category, number][];
  const top = why === 'month' ? { h: 'এই মাসের সীমা শেষ', p: `মাসে ২টি জিনিস নেওয়া যায়, যাতে সবাই সুযোগ পান। আবার চাইতে পারবেন ${dateBn(l.resetsAt)} থেকে।` } : why === 'category' ? { h: 'এই ধরনের জিনিসে এখন বিরতি', p: 'একই ধরনের জিনিস ৩ মাসে একবার নেওয়া যায়। অন্য ক্যাটাগরির জিনিস এখনই চাইতে পারবেন।' } : why === 'pending' ? { h: '৩টি অনুরোধ অপেক্ষায় আছে', p: 'উত্তর না আসা পর্যন্ত নতুন অনুরোধ করা যাবে না। চাইলে একটি তুলে নিয়ে জায়গা খালি করুন।' } : why === 'blocked' || l.blockedUntil ? { h: '৩০ দিন অনুরোধ বন্ধ', p: 'দুইবার বাছাই হয়েও জিনিস নিতে যাননি। এতে দাতা আর অন্যরা অপেক্ষায় থাকেন।' } : null;
  const Box = ({ a, b, c }: { a: string; b: string; c: string }) => <Card style={{ gap: 2 }}><T v="small" c={color.text2}>{a}</T><T v="h2">{b}</T><T v="small" c={color.text2}>{c}</T></Card>;
  return (
    <Screen title="আমার সীমা" cta={top ? why === 'pending' ? <Btn title="আমার অনুরোধ দেখুন" onPress={() => router.navigate('/requests')} /> : why === 'blocked' || l.blockedUntil ? <><Btn title="নিয়মগুলো পড়ুন" onPress={() => router.push('/rules')} /><Btn kind="ghost" title="ভুল মনে হলে জানান" onPress={() => router.push('/appeal?what=block')} /></> : <><Btn title="মনে করিয়ে দিন" onPress={async () => { await services.notices.remind('limit'); toast('সময় হলে নোটিফিকেশনে জানাব'); }} /><Btn kind="ghost" title="অন্য জিনিস দেখুন" onPress={() => router.navigate('/home')} /></> : undefined}>
      {top && <><T v="h2" role="header">{top.h}</T><T c={color.text2}>{top.p}</T></>}
      {why === 'pending' && <Card>{l.waiting.map((r) => <Row key={r.id} icon={catOf(r.post.category).icon} title={r.post.title} sub="অপেক্ষায়" onPress={() => router.push(`/item/${r.postId}`)} />)}</Card>}
      <Box a="এ মাসে পেয়েছেন" b={`${bn(l.month)}/${bn(l.monthMax)}`} c={`${dateBn(l.resetsAt)} থেকে আবার শুরু হবে`} />
      <Box a="অপেক্ষায় অনুরোধ" b={`${bn(l.pending)}/${bn(l.pendingMax)}`} c={l.pendingMax > l.pending ? `আরও ${bn(l.pendingMax - l.pending)}টি অনুরোধ করতে পারবেন` : 'এখন আর অনুরোধ করা যাবে না'} />
      <Box a="একই ক্যাটাগরি" b="৩ মাসে ১ বার" c={cats.length ? cats.map(([k, t]) => `${catOf(k).label}: ${dateBn(t)} থেকে`).join(', ') : 'এখন সব ক্যাটাগরি খোলা'} />
      <Box a="বাছাই হয়ে না গেলে" b={`${bn(l.noShows)}/২ বার`} c={l.blockedUntil ? `${dateBn(l.blockedUntil)} পর্যন্ত অনুরোধ বন্ধ` : '২ বার হলে ৩০ দিন অনুরোধ বন্ধ থাকবে'} />
      <Note>সীমা আছে যাতে বেশি মানুষ সুযোগ পান, আর কেউ বিক্রির জন্য জিনিস না নেন।</Note>
    </Screen>
  );
}
