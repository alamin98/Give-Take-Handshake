import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { Redirect } from 'expo-router';
import { Btn, Card, Input, Loading, Note, Photo, Pick, ProblemCard, Screen, T, Tag } from '@/components/ui';
import { agoBn, bn, phoneBn } from '@/lib/bn';
import { services } from '@/services';
import { toast } from '@/state/toast';
import { useAction, useMe, useQuery } from '@/state/useQuery';
import { color } from '@/theme/tokens';

type Tab = 'ids' | 'posts' | 'disputes' | 'reports' | 'appeals';
/** The team's work list. A small first version of the admin panel; the server checks the role on every call. */
export default function Admin() {
  const { data: me } = useMe(), api = services.admin, [tab, setTab] = useState<Tab>('ids'), q = useQuery(async () => (me?.admin && api ? api.queue() : null), [me?.id]);
  if (me === undefined) return <Loading title="রিভিউ" />;
  if (!me?.admin || !api) return <Redirect href="/home" />;
  if (!q.data) return <Screen title="রিভিউ">{q.error ? <ProblemCard error={q.error} retry={q.retry} /> : <T>দেখা হচ্ছে…</T>}</Screen>;
  const d = q.data, now = services.now(), n = (k: Tab, l: string) => ({ id: k, label: `${l} (${bn(d[k].length)})` });
  return (
    <Screen title="রিভিউ">
      <Pick options={[n('ids', 'আইডি'), n('posts', 'পোস্ট'), n('disputes', 'পাইনি'), n('reports', 'রিপোর্ট'), n('appeals', 'আপিল')]} value={tab} onChange={setTab} />
      {!d[tab].length && <Note tone="ok">এখানে এখন কোনো কাজ বাকি নেই।</Note>}
      {tab === 'ids' && d.ids.map((x) => <IdCard key={x.id} x={x} ago={agoBn(x.at, now)} />)}
      {tab === 'posts' && d.posts.map((p) => <Decide key={p.id} what="decidePost" build={(k, note) => ({ id: p.id, decision: k, note })} note="কী বদলাতে হবে (ঐচ্ছিক)" options={[['live', 'প্রকাশ করুন', 'primary'], ['needs_change', 'বদলাতে বলুন', 'secondary'], ['rejected', 'বাতিল', 'danger']]}>
        <View style={{ flexDirection: 'row', gap: 6 }}>{p.photos.map((x) => <Photo key={x} src={x} style={{ width: 96, height: 96, borderRadius: 12 }} />)}</View><T v="h3">{p.title}</T><T v="small">{p.description}</T><Tag tone="warn" text={p.reviewNote === 'banned' ? 'নিষিদ্ধ জিনিস হতে পারে' : 'AI নিশ্চিত নয়'} /></Decide>)}
      {tab === 'disputes' && d.disputes.map((x) => <Decide key={x.id} what="decideDispute" build={(k) => ({ requestId: x.id, delivered: k === 'yes' })} options={[['yes', 'জিনিস পৌঁছেছে', 'primary'], ['no', 'পৌঁছায়নি', 'secondary']]}><T v="h3">{x.title}</T><T v="small">দাতা: {x.donor} · {phoneBn(x.donor_phone ?? '')}</T><T v="small">গ্রহীতা: {x.receiver} · {phoneBn(x.receiver_phone ?? '')}</T><T c={color.text2}>{x.reply}</T></Decide>)}
      {tab === 'reports' && d.reports.map((x) => <Decide key={x.id} what="closeReport" build={(k) => ({ id: x.id, suspend: k === 'yes' })} options={[['no', 'সমস্যা নেই', 'secondary'], ['yes', 'অ্যাকাউন্ট স্থগিত করুন', 'danger']]}><T v="h3">{x.reason}</T><T v="small">যার নামে: {x.target ?? 'জানা নেই'} · মোট রিপোর্ট {bn(x.total)}টি</T>{x.title && <T v="small">পোস্ট: {x.title}</T>}{!!x.note && <T c={color.text2}>{x.note}</T>}</Decide>)}
      {tab === 'appeals' && d.appeals.map((x) => <Decide key={x.id} what="closeAppeal" needNote note="তাকে যা জানাবেন" build={(k, answer) => ({ id: x.id, restore: k === 'yes', answer })} options={[['no', 'উত্তর পাঠান', 'primary'], ...(x.suspended ? [['yes', 'অ্যাকাউন্ট ফেরত দিন', 'secondary'] as const] : [])]}><T v="h3">{x.name}</T><T v="small" c={color.text2}>বিষয়: {x.what}</T><T>{x.text}</T></Decide>)}
    </Screen>
  );
}
type Kind = 'primary' | 'secondary' | 'danger';
function Decide({ children, what, build, options, note, needNote }: { children: React.ReactNode; what: Parameters<NonNullable<typeof services.admin>['decide']>[0]; build: (k: string, note?: string) => object; options: readonly (readonly [string, string, Kind])[]; note?: string; needNote?: boolean }) {
  const { busy, act } = useAction(), [t, setT] = useState('');
  return <Card>{children}{note && <Input value={t} onChangeText={setT} placeholder={note} maxLength={200} />}{options.map(([k, l, kind]) => <Btn key={k} small kind={kind} busy={busy} disabled={needNote && t.trim().length < 2} title={l} onPress={() => act(() => services.admin!.decide(what, build(k, t.trim() || undefined)), () => toast('সিদ্ধান্ত রাখা হয়েছে'))} />)}</Card>;
}
function IdCard({ x, ago }: { x: { id: string; kind: string; name: string; photo: string }; ago: string }) {
  const { busy, act } = useAction(), [no, setNo] = useState(''), go = (decision: string) => act(() => services.admin!.decide('decideId', { id: x.id, decision, number: no || undefined }), () => toast('সিদ্ধান্ত রাখা হয়েছে, ছবি মুছে গেছে'));
  return (
    <Card><T v="h3">{x.name}</T><T v="small" c={color.text2}>{x.kind === 'nid' ? 'জাতীয় পরিচয়পত্র' : 'স্টুডেন্ট আইডি'} · {ago}</T><Image source={{ uri: x.photo }} accessibilityLabel="আইডির ছবি" resizeMode="contain" style={{ width: '100%', height: 230, borderRadius: 12, backgroundColor: color.subtle }} />
      <T v="small">অ্যাকাউন্টের নাম আর কার্ডের নাম মেলে? তারপর কার্ডের নম্বর লিখুন। নম্বরটি জমা থাকে না, শুধু একই কার্ড আবার এলে ধরা পড়ে।</T><Input value={no} onChangeText={setNo} placeholder="কার্ডের নম্বর" maxLength={30} />
      <Btn small busy={busy} disabled={no.trim().length < 4} title="মিলেছে, অনুমোদন দিন" onPress={() => go('approved')} /><Btn small kind="secondary" busy={busy} title="ছবি পড়া যায় না" onPress={() => go('unreadable')} /><Btn small kind="danger" busy={busy} title="মেলেনি" onPress={() => go('rejected')} /></Card>
  );
}
