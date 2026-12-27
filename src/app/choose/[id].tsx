import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '@/components/Icon';
import { AiNote, Bar, Btn, Card, H, Loading, Note, Num, Problem, Screen, Sheet, T, Tag } from '@/components/ui';
import { bn, DAY, HOUR, whenBn } from '@/lib/bn';
import { services } from '@/services';
import { useAction, useQuery } from '@/state/useQuery';
import { color } from '@/theme/tokens';

/** D7, D7.1, D8. Nothing is hidden: a request AI doubts is shown last with the reason. */
export default function Choose() {
  const { id } = useLocalSearchParams<{ id: string }>(); const [pick, setPick] = useState<string>(), [sure, setSure] = useState(false), { busy, act } = useAction();
  const { data, error, loading, retry } = useQuery(async () => { const [post, list, sum] = await Promise.all([services.posts.get(id), services.requests.forPost(id), services.ai.summary(id).catch(() => '')]); return { post, sum, list: list.filter((r) => ['pending', 'not_selected'].includes(r.status)) }; }, [id]);
  if (loading) return <Loading title="অনুরোধ" />;
  if (!data) return <Problem title="অনুরোধ" error={error} retry={retry} />;
  const { post, list, sum } = data, now = services.now(), open = now >= post.selectOpensAt, live = post.status === 'live', at = list.findIndex((r) => r.id === pick), chosen = list[at];
  if (!live && !busy) return <Screen title="অনুরোধ" cta={<Btn title="পোস্টের অবস্থা দেখুন" onPress={() => router.replace(post.status === 'reserved' ? `/handover/${id}` : ['given', 'completed'].includes(post.status) ? `/given-status/${id}` : `/my-post/${id}`)} />}><Note tone="ok">এই পোস্টে বাছাই হয়ে গেছে।</Note></Screen>;
  return (
    <Screen title={`অনুরোধ (${bn(list.length)})`} cta={!list.length ? undefined : open ? <><T v="small" center c={color.text2}>বাছাইয়ের পর শুধু তার নাম আর ফোন দেখবেন</T><Btn disabled={!chosen} title={chosen ? `অনুরোধ ${bn(at + 1)} কে বেছে নিন` : 'একজনকে বেছে নিন'} onPress={() => setSure(true)} /></> : <Btn disabled title={`${whenBn(post.selectOpensAt, now)} থেকে বাছাই করুন`} onPress={() => {}} />}>
      {!list.length ? <Note>এখনো কোনো অনুরোধ আসেনি। শেয়ার করলে সাধারণত দ্রুত আসে।</Note> : open ? <><Note tone="ok">এখন একজনকে বেছে নিতে পারবেন।</Note>{!!sum && <AiNote title="AI সারাংশ" footer={<T v="caption" c={color.text2}>বাছাই আপনার হাতে, AI কাউকে বেছে দেয় না</T>}>{sum}</AiNote>}</>
        : <View style={s.lock}><View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Icon name="clock" size={20} c={color.textInfo} /><T v="bodyStrong" style={{ flex: 1 }}>বাছাই খুলবে {whenBn(post.selectOpensAt, now)}</T></View><T v="small">পোস্টের ২৪ ঘণ্টা পর বাছাই খোলে, যাতে আরও কয়েকজন দেখার সময় পান।</T><Bar value={1 - (post.selectOpensAt - now) / DAY} /><T v="small" c={color.text2}>{bn(list.length)}টি অনুরোধ · {bn(Math.ceil((post.selectOpensAt - now) / HOUR))} ঘণ্টা বাকি</T></View>}
      {list.map((r, i) => { const on = pick === r.id; return (
        <Pressable key={r.id} disabled={!open} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={`অনুরোধ ${bn(i + 1)}`} onPress={() => setPick(r.id)}>
          <Card style={[{ gap: 8 }, on && { borderColor: color.brandStrong, borderWidth: 2, backgroundColor: color.brandSubtle }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}><T v="bodyStrong" style={{ flex: 1 }}>অনুরোধ {bn(i + 1)}</T>{open && <View style={[s.radio, on && { backgroundColor: color.brandStrong, borderColor: color.brandStrong }]}>{on && <Icon name="check" size={16} c={color.onBrand} sw={3} />}</View>}</View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}><Tag icon="user" text={r.forRelative ? `আত্মীয়ের জন্য · ${r.who}` : r.who} /><Tag icon="gift" text={`আগে পেয়েছেন: ${bn(r.receivedBefore)}টি`} /><Tag icon="pin" text={`${r.area} · ${bn(r.km)} কিমি`} /></View>
            <T>{r.note ? `“${r.note}”` : r.reasons.join(', ')}</T>{r.aiFlag && <Note tone="warn">AI-এর ধারণা: {r.aiFlag}। ভুলও হতে পারে, সিদ্ধান্ত আপনার।</Note>}
          </Card>
        </Pressable>); })}
      <Sheet open={sure && !!chosen} onClose={() => setSure(false)}><H>অনুরোধ {bn(at + 1)} কে বেছে নেবেন?</H>{!!chosen?.note && <Note tone="off" icon="user">“{chosen.note}”</Note>}<Num n="১">তার নাম আর ফোন নম্বর দেখবেন, তিনিও আপনারটা দেখবেন</Num><Num n="২">{list.length > 1 ? `বাকি ${bn(list.length - 1)} জনকে ভদ্রভাবে জানিয়ে দেওয়া হবে` : 'পোস্টটি আর কেউ চাইতে পারবেন না'}</Num><Num n="৩">তিনি {bn(post.pickupDays)} দিনের মধ্যে নিতে আসবেন</Num><Btn busy={busy} title="হ্যাঁ, বেছে নিন" onPress={() => act(async () => { await services.handover.select(chosen.id); setSure(false); router.replace(`/handover/${id}`); })} /><Btn kind="secondary" title="আবার দেখি" onPress={() => setSure(false)} /></Sheet>
    </Screen>
  );
}
const s = StyleSheet.create({ lock: { backgroundColor: color.infoSubtle, borderRadius: 16, padding: 16, gap: 8 }, radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: color.borderStrong, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' } });
