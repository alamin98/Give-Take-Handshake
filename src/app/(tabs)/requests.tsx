import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { MyPost, startPost } from '@/components/Giving';
import { Btn, Card, Circle, H, P, Photo, ProblemCard, Screen, Skeleton, T, Tag, Tone } from '@/components/ui';
import { bn, dateOfBn, whenBn } from '@/lib/bn';
import { ItemRequest, Post, services } from '@/services';
import { setFilter, useMode } from '@/state/draft';
import { useAction, useMe, useQuery } from '@/state/useQuery';
import { color, shadow } from '@/theme/tokens';

type R = ItemRequest & { post: Post };
const ACTIVE = ['pending', 'selected', 'given', 'not_received', 'no_show_check'];
function view(r: R): { tag: string; tone: Tone; line: string; to?: string; cta?: string } {
  const now = services.now();
  switch (r.status) {
    case 'selected': return { tag: r.numberProblem ? 'নম্বর মিলিয়ে নিন' : 'বাছাই হয়েছেন', tone: r.numberProblem ? 'warn' : 'ok', line: `${dateOfBn(r.post.pickupBy!)} মধ্যে নিতে যান`, cta: 'দেখুন', to: r.numberProblem ? `/fix-phone/${r.id}` : `/selected/${r.id}` };
    case 'given': return { tag: 'পেয়েছেন?', tone: 'warn', line: 'দাতা বলেছেন দিয়ে দিয়েছেন', cta: 'জানান', to: `/received/${r.id}` };
    case 'not_received': return { tag: 'আমরা দেখছি', tone: 'info', line: 'দুই পক্ষের কথা মিলিয়ে জানাব' };
    case 'no_show_check': return { tag: 'উত্তর দিন', tone: 'warn', line: 'দাতা বলছেন আপনি যাননি', cta: 'উত্তর দিন', to: `/no-show-reply/${r.id}` };
    case 'received': return { tag: 'পেয়েছেন', tone: 'ok', line: 'দান সম্পন্ন হয়েছে' };
    case 'not_selected': return { tag: 'বাছাই হয়নি', tone: 'off', line: 'অন্য একজন পেয়েছেন, সীমা কাটেনি' };
    case 'no_show': return { tag: 'নিতে যাননি', tone: 'bad', line: 'একবার গোনা হয়েছে', cta: 'সীমা দেখুন', to: '/limits' };
    case 'cancelled': return { tag: 'বাতিল হয়েছে', tone: 'off', line: 'সীমা ফেরত পেয়েছেন' };
    default: return { tag: `${bn(r.post.requestCount)} জন চেয়েছেন`, tone: 'info', line: now >= r.post.selectOpensAt ? 'দাতা যেকোনো সময় বেছে নেবেন' : `${whenBn(r.post.selectOpensAt, now)} বাছাই খুলবে` };
  }
}
export default function Requests() { return useMode() === 'give' ? <Incoming /> : <Mine />; }
/** A donor sees the posts that people asked for. */
function Incoming() {
  const { data: me } = useMe(), q = useQuery(async () => (me ? (await services.posts.mine()).filter((p) => p.requestCount && !['completed', 'expired', 'rejected'].includes(p.status)) : []), [me?.id]);
  const head = <View style={{ paddingHorizontal: 16, paddingVertical: 10 }}><T v="h2" role="header">আসা অনুরোধ</T></View>;
  if (q.error && !(Array.isArray(q.data) ? q.data.length : q.data)) return <Screen header={head}><ProblemCard error={q.error} retry={q.retry} /></Screen>;
  if (me === undefined || !q.data) return <Screen header={head}><Skeleton h={130} r={16} /><Skeleton h={130} r={16} /></Screen>;
  if (!q.data.length) return <Screen header={head} center><Circle icon="inbox" tone="brand" /><H center>এখনো কোনো অনুরোধ আসেনি</H><P center>আপনার জিনিস কেউ চাইলে এখানে দেখাবে, সেখান থেকেই একজনকে বেছে নেবেন।</P><Btn title="জিনিস দান করুন" onPress={() => startPost(me)} /></Screen>;
  return <Screen header={head}>{q.data.map((p) => <MyPost key={p.id} p={p} />)}</Screen>;
}
function Mine() {
  const { data: me } = useMe(); const [done, setDone] = useState(false); const { busy, act } = useAction();
  const q = useQuery(async () => (me ? { list: (await services.requests.mine()) as R[], limits: await services.requests.limits() } : null), [me?.id]);
  const head = <View style={{ paddingHorizontal: 16, paddingVertical: 10 }}><T v="h2" role="header">আমার অনুরোধ</T></View>;
  if (me === null) return <Screen header={head} center cta={<Btn title="লগইন করুন" onPress={() => router.push('/login?intent=want')} />}><Circle icon="inbox" tone="brand" /><H center>লগইন করলে অনুরোধ দেখবেন</H><P center>কোনটা অপেক্ষায়, কোনটায় বাছাই হয়েছেন, সব এক জায়গায়।</P></Screen>;
  if (q.error && !(Array.isArray(q.data) ? q.data.length : q.data)) return <Screen header={head}><ProblemCard error={q.error} retry={q.retry} /></Screen>;
  if (!q.data) return <Screen header={head}><Skeleton h={76} r={16} /><Skeleton h={130} r={16} /><Skeleton h={130} r={16} /></Screen>;
  const { list, limits } = q.data, on = list.filter((r) => ACTIVE.includes(r.status)), off = list.filter((r) => !ACTIVE.includes(r.status)), shown = done ? off : on;
  if (!list.length) return <Screen header={head} center><Circle icon="inbox" tone="brand" /><H center>এখনো কোনো অনুরোধ নেই</H><P center>পছন্দের জিনিস খুঁজে “নিতে চাই” চাপুন, অনুরোধ এখানে দেখাবে।</P><Btn title="জিনিস দেখুন" onPress={() => router.navigate('/home')} /></Screen>;
  return (
    <Screen header={head}>
      <Pressable accessibilityRole="button" accessibilityLabel="আমার সীমা" onPress={() => router.push('/limits')} style={s.limits}><View style={{ flex: 1 }}><T v="small" c={color.text2}>এ মাসে পেয়েছেন</T><T v="h3">{bn(limits.month)}/{bn(limits.monthMax)}</T></View><View style={{ flex: 1 }}><T v="small" c={color.text2}>অপেক্ষায়</T><T v="h3">{bn(limits.pending)}/{bn(limits.pendingMax)}</T></View></Pressable>
      <View accessibilityRole="tablist" style={s.tabs}>{([[false, `চলমান (${bn(on.length)})`], [true, `শেষ (${bn(off.length)})`]] as const).map(([k, l]) => <Pressable key={l} accessibilityRole="tab" accessibilityState={{ selected: done === k }} onPress={() => setDone(k)} style={[s.tab, done === k && s.tabOn]}><T v="bodyStrong" c={done === k ? color.text : color.text2}>{l}</T></Pressable>)}</View>
      {!shown.length && <Card style={{ alignItems: 'center', paddingVertical: 28 }}><T c={color.text2} center>{done ? 'এখনো কিছু শেষ হয়নি' : 'এখন কোনো চলমান অনুরোধ নেই'}</T></Card>}
      {shown.map((r) => { const v = view(r); return (
        <Card key={r.id} style={{ padding: 12 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={r.post.title} onPress={() => router.push(v.to ?? `/item/${r.postId}`)} style={{ flexDirection: 'row', gap: 12 }}><Photo src={r.post.photos[0]} style={{ width: 72, height: 72, borderRadius: 12 }} /><View style={{ flex: 1, alignItems: 'flex-start', gap: 2 }}><T v="bodyStrong" lines={1}>{r.post.title}</T><T v="small" c={color.text2}>{r.post.area}</T><Tag text={v.tag} tone={v.tone} /></View></Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><T v="small" style={{ flex: 1 }}>{v.line}</T>{v.cta ? <Btn small title={v.cta} onPress={() => router.push(v.to!)} /> : r.status === 'pending' ? <Btn small kind="secondary" disabled={busy} title="তুলে নিন" onPress={() => act(() => services.requests.withdraw(r.id))} /> : r.status === 'not_selected' ? <Btn small kind="secondary" title="এমন আরও" onPress={() => { setFilter({ categories: [r.post.category] }); router.navigate('/home'); }} /> : null}</View>
        </Card>); })}
    </Screen>
  );
}
const s = StyleSheet.create({ limits: { flexDirection: 'row', backgroundColor: color.brandSubtle, borderRadius: 16, padding: 14 }, tabs: { flexDirection: 'row', backgroundColor: color.subtle, borderRadius: 14, padding: 4 }, tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 11 }, tabOn: { backgroundColor: color.surface, ...shadow } });
