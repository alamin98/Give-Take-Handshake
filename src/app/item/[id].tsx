import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '@/components/Icon';
import { daysLeft } from '@/components/PostCard';
import { ShareSheet } from '@/components/ShareSheet';
import { Avatar, Btn, Card, Link, Loading, Note, Num, Photo, Problem, Row, Screen, T, Tag } from '@/components/ui';
import { bn, dateBn, whenBn } from '@/lib/bn';
import { catOf, condOf } from '@/lib/labels';
import { Post, services } from '@/services';
import { setFilter } from '@/state/draft';
import { useAction, useQuery } from '@/state/useQuery';
import { color } from '@/theme/tokens';

/** R4 detail with its states: open, already requested, limit reached, gone, own post. */
export default function Item() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, retry } = useQuery(async () => { const [post, gate, mine] = await Promise.all([services.posts.get(id), services.requests.gate(id), services.requests.mineFor(id)]); return { post, gate, mine }; }, [id]);
  const [shot, setShot] = useState(0); const [share, setShare] = useState<Post | null>(null); const { busy, act } = useAction();
  if (loading) return <Loading title="জিনিসের বিবরণ" />;
  if (!data) return <Problem title="জিনিসের বিবরণ" error={error} retry={retry} />;
  const { post: p, gate, mine } = data, why = gate.ok ? null : gate.why, now = services.now();
  const more = () => { setFilter({ categories: [p.category] }); router.navigate('/home'); };
  const shareBtn = <Pressable accessibilityRole="button" onPress={() => setShare(p)} style={s.share}><Icon name="share" size={18} c={color.textBrand} /><T v="bodyStrong" c={color.textBrand}>শেয়ার</T></Pressable>;
  const gone = why === 'closed';
  const next = (to: string) => router.push(to);
  const want = () => next(why === 'login' ? `/login?intent=want&post=${p.id}` : why === 'phone' ? `/phone?intent=want&post=${p.id}` : why === 'id' ? `/id?post=${p.id}` : why === 'id_pending' ? `/id-status?post=${p.id}` : `/request/${p.id}`);

  let cta;
  if (why === 'own') cta = <Btn title="আমার পোস্টে যান" onPress={() => next(`/my-post/${p.id}`)} />;
  else if (why === 'exists' && mine) cta = mine.status === 'selected' ? <Btn title="বাছাই হয়েছেন, দেখুন" onPress={() => next(`/selected/${mine.id}`)} /> : mine.status === 'given' ? <Btn title="পেয়েছেন কি না জানান" onPress={() => next(`/received/${mine.id}`)} /> : <><Btn kind="secondary" title="আমার অনুরোধ দেখুন" onPress={() => router.navigate('/requests')} />{mine.status === 'pending' && <Btn kind="ghost" busy={busy} title="অনুরোধ তুলে নিন" onPress={() => act(() => services.requests.withdraw(mine.id))} />}</>;
  else if (gone) cta = <><Btn title={`এমন আরও ${catOf(p.category).label} দেখুন`} onPress={more} /><Btn kind="ghost" title="হোমে ফিরে যান" onPress={() => router.navigate('/home')} /></>;
  else if (why === 'month' || why === 'category' || why === 'blocked') cta = <><Btn disabled title={`${dateBn(gate.ok ? 0 : gate.until!)} থেকে অনুরোধ করা যাবে`} onPress={() => {}} /><Btn kind="ghost" title="আমার সীমা দেখুন" onPress={() => next(`/limits?why=${why}`)} /></>;
  else cta = <>{(why === 'login' || why === 'phone' || why === 'id') && <View style={s.why}><Icon name="info" size={18} c={color.text2} /><T v="small" c={color.text2} style={{ flexShrink: 1 }}>{why === 'login' ? 'অনুরোধ করতে লগইন আর একবার আইডি যাচাই লাগবে' : 'একবার আইডি যাচাই লাগবে, তারপর আর নয়'}</T></View>}<Btn title={why === 'pending' ? '৩টি অনুরোধ অপেক্ষায় আছে' : 'আমি নিতে চাই'} onPress={() => (why === 'pending' ? next('/limits?why=pending') : want())} /></>;

  return (
    <Screen title="জিনিসের বিবরণ" right={shareBtn} cta={cta}>
      <View style={gone && { opacity: 0.45 }}><Photo src={p.photos[shot]} label={p.title} style={s.big} /><View style={s.count}><T v="caption">{bn(shot + 1)}/{bn(p.photos.length)}</T></View></View>
      {p.photos.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8 }}>{p.photos.map((x, i) => <Pressable key={x + i} accessibilityRole="button" accessibilityLabel={`ছবি ${bn(i + 1)}`} onPress={() => setShot(i)}><Photo src={x} style={[s.thumb, i === shot && { borderColor: color.brandStrong }]} /></Pressable>)}</ScrollView>}
      <T v="h2" role="header">{p.title}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}><Tag tone="ok" icon="check" text={condOf(p.condition).tag} />{!gone && <Tag tone="amber" icon="clock" text={daysLeft(p)} />}<Tag icon={catOf(p.category).icon} text={catOf(p.category).label} /></View>
      {gone ? <Card style={{ backgroundColor: color.subtle }}><Row icon="x" tone="off" title="জিনিসটি এখন আর নেই" sub="অন্য একজন পেয়েছেন বা দাতা থামিয়েছেন। আপনার সীমা থেকে কিছু কাটেনি।" /></Card>
        : why === 'exists' && mine ? <><Card><Row icon="check" tone="ok" title="আপনার অনুরোধ পাঠানো হয়েছে" sub={mine.note ? `আপনার কারণ: “${mine.note}”` : `কারণ: ${mine.reasons.join(', ')}`} /></Card><Note>{now >= p.selectOpensAt ? 'দাতা এখন যেকোনো সময় বেছে নেবেন।' : `${whenBn(p.selectOpensAt, now)} বাছাই খুলবে।`} ফল যা-ই হোক, নোটিফিকেশনে জানাব।</Note></>
        : why === 'month' ? <Note>এই মাসে আপনি ২টি জিনিস পেয়েছেন। সীমা থাকে যাতে বেশি মানুষ সুযোগ পান।</Note>
        : why === 'category' ? <Note>একই ধরনের জিনিস ৩ মাসে একবার নেওয়া যায়। অন্য ক্যাটাগরির জিনিস এখনই চাইতে পারবেন।</Note>
        : why === 'blocked' ? <Note tone="warn">দুইবার বাছাই হয়েও নিতে যাননি, তাই ৩০ দিন অনুরোধ বন্ধ।</Note> : null}
      {!gone && <Card style={{ gap: 6 }}><View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Icon name="users" c={color.textBrand} /><T v="bodyStrong">{p.requestCount ? `${bn(p.requestCount)} জন চেয়েছেন` : 'আপনিই প্রথম চাইতে পারেন'}</T></View><T v="small" c={color.text2}>পোস্টের ২৪ ঘণ্টা পর থেকে দাতা একজনকে বেছে নিতে পারবেন। তার আগে আপনার নাম-ফোন দেখবেন না।</T></Card>}
      <T v="h3" role="header">বিবরণ</T><T c={color.text2}>{p.description}</T>
      <Card style={{ gap: 14 }}><Row icon="pin" title={p.area} sub="দেখা করার জায়গা ফোনে ঠিক হবে" /><Row icon="clock" title={`বাছাইয়ের পর ${bn(p.pickupDays)} দিনের মধ্যে`} sub={`সুবিধা: ${p.times.join(', ')}`} />{p.included.length > 0 && <Row icon="box" title={p.included.join(', ')} sub="সাথে যা আছে" />}</Card>
      <Card><View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Avatar name={p.donorName} /><View><T v="bodyStrong">দিচ্ছেন {p.donorName}</T><T v="small" c={color.text2}>{p.donorGiven ? `এ পর্যন্ত ${bn(p.donorGiven)}টি জিনিস দিয়েছেন` : 'প্রথমবার দিচ্ছেন'}</T></View></View></Card>
      <Note tone="warn">কেউ টাকা চাইলে দেবেন না, রিপোর্ট করুন। এখানে সবকিছু বিনামূল্যে।</Note>
      <T v="h3" role="header">কীভাবে পাবেন</T><Num n="১">অনুরোধ পাঠান, কেন দরকার এক লাইনে লিখুন</Num><Num n="২">দাতা আপনাকে বেছে নিলে নোটিফিকেশন পাবেন</Num><Num n="৩">ফোনে সময় ঠিক করে নিজে গিয়ে নিয়ে আসুন</Num>
      {why !== 'own' && <Link icon="flag" title="এই পোস্টে সমস্যা? রিপোর্ট করুন" onPress={() => next(why === 'login' ? '/login?intent=want' : `/report?post=${p.id}&user=${p.donorId}&name=${p.donorName}`)} />}
      <ShareSheet post={share} onClose={() => setShare(null)} />
    </Screen>
  );
}
const s = StyleSheet.create({ share: { flexDirection: 'row', gap: 8, alignItems: 'center', borderWidth: 1, borderColor: color.border, backgroundColor: color.surface, borderRadius: 999, minHeight: 46, paddingHorizontal: 14 }, big: { width: '100%', height: 270, borderRadius: 16 }, count: { position: 'absolute', right: 12, bottom: 12, backgroundColor: color.surface, borderRadius: 999, paddingHorizontal: 10 }, thumb: { width: 72, height: 56, borderRadius: 10, borderWidth: 2, borderColor: 'transparent' }, why: { flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center' } });
