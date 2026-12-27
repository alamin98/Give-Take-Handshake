import { useState } from 'react';
import { View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Icon } from '@/components/Icon';
import { Btn, Card, Check, Input, Loading, Note, Photo, Pick, Problem, Screen, T } from '@/components/ui';
import { bn } from '@/lib/bn';
import { services } from '@/services';
import { useAction, useQuery } from '@/state/useQuery';
import { color } from '@/theme/tokens';

const WHO = ['শিক্ষার্থী', 'চাকরি করি', 'ঘর সামলাই', 'অন্যান্য'] as const, WHY = ['পড়াশোনা', 'অনলাইন ক্লাস', 'কাজের জন্য', 'অন্য কারণ'] as const, REL = ['মা / বাবা', 'ভাই / বোন', 'সন্তান', 'অন্য'] as const;
export default function RequestForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useQuery(async () => { const [post, gate, limits] = await Promise.all([services.posts.get(id), services.requests.gate(id), services.requests.limits()]); return { post, gate, limits }; }, [id]);
  const [rel, setRel] = useState(false), [relation, setRelation] = useState<string>(), [who, setWho] = useState<string>(), [why, setWhy] = useState<string[]>([]), [note, setNote] = useState(''), [ok, setOk] = useState(false);
  const { busy, act } = useAction();
  if (q.loading) return <Loading title="অনুরোধ" />;
  if (!q.data) return <Problem title="অনুরোধ" error={q.error} retry={q.retry} />;
  const { post, gate, limits } = q.data;
  if (!gate.ok && !busy) return ['month', 'category', 'pending', 'blocked'].includes(gate.why) ? <Redirect href={`/limits?why=${gate.why}`} /> : <Redirect href={`/item/${id}`} />;
  const ready = !!who && why.length > 0 && ok && (!rel || !!relation);
  const send = () => act(async () => { const r = await services.requests.send(id, { forRelative: rel, relation: rel ? relation : undefined, who: who!, reasons: why, note: note.trim() }); router.replace(`/request-sent/${r.id}`); });
  return (
    <Screen title="অনুরোধ" cta={<>{!ready && <T v="small" c={color.text2} center>কে, কেন দরকার আর নিতে পারবেন কি না জানান</T>}<Btn busy={busy} disabled={!ready} title="অনুরোধ পাঠান" onPress={send} /></>}>
      <Card style={{ flexDirection: 'row', alignItems: 'center' }}><Photo src={post.photos[0]} style={{ width: 56, height: 56, borderRadius: 10 }} /><View style={{ flex: 1 }}><T v="bodyStrong">{post.title}</T><T v="small" c={color.text2}>{post.area} · {post.donorName} দিচ্ছেন</T></View></Card>
      <T v="bodyStrong">কার জন্য চাইছেন?</T><Pick options={[{ id: 'me', label: 'আমার জন্য', icon: 'user' }, { id: 'rel', label: 'আত্মীয়ের জন্য', icon: 'users' }]} value={rel ? 'rel' : 'me'} onChange={(v) => setRel(v === 'rel')} />
      {rel && <><T v="bodyStrong">সম্পর্ক</T><Pick options={REL} value={relation as (typeof REL)[number]} onChange={setRelation} /><Note tone="warn">আত্মীয়ের নাম বা নম্বর লাগবে না। যোগাযোগ করবেন আর জিনিস নেবেন আপনি, সীমাও আপনার নামে গোনা হবে।</Note></>}
      <T v="bodyStrong">{rel ? 'তিনি কে?' : 'আপনি কে?'}</T><Pick options={WHO} value={who as (typeof WHO)[number]} onChange={setWho} />
      <View><T v="bodyStrong">কেন দরকার?</T><T v="small" c={color.text2}>দাতা শুধু এটুকুই দেখবেন, আপনার নাম নয়</T></View><Pick options={WHY} value={why as (typeof WHY)[number][]} onChange={(v) => setWhy(why.includes(v) ? why.filter((x) => x !== v) : [...why, v])} />
      <T v="small">এক লাইনে লিখুন (ঐচ্ছিক)</T><Input multi maxLength={150} value={note} onChangeText={setNote} placeholder="যেমন: অনলাইন ক্লাস আর অ্যাসাইনমেন্টের জন্য দরকার" /><T v="small" c={color.text2}>{bn(note.length)}/১৫০</T>
      <Check on={ok} onChange={setOk}>বাছাই হলে {bn(post.pickupDays)} দিনের মধ্যে নিজে গিয়ে নিতে পারব</Check>
      <View style={{ flexDirection: 'row', gap: 10, backgroundColor: color.subtle, borderRadius: 14, padding: 14 }}><Icon name="info" size={20} c={color.text2} /><T v="small" style={{ flex: 1 }}>এ মাসে আরও {bn(limits.monthMax - limits.month)}টি জিনিস নিতে পারবেন · অপেক্ষায় {bn(limits.pending)}/{bn(limits.pendingMax)} অনুরোধ</T></View>
    </Screen>
  );
}
