import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { bn, dateOfBn, whenBn } from '@/lib/bn';
import { Post, services, User } from '@/services';
import { hide, resetDraft, useHidden } from '@/state/draft';
import { useQuery } from '@/state/useQuery';
import { color, fit } from '@/theme/tokens';
import { Icon } from './Icon';
import { Rings } from './Pattern';
import { Btn, Card, Num, Photo, ProblemCard, Skeleton, Strip, T, Tag } from './ui';

export const startPost = (me?: User | null) => { resetDraft(); router.push(!me ? '/login?intent=give' : !me.phone ? '/phone?intent=give' : '/post/new'); };

export function postState(p: Post): { tag: string; tone: 'ok' | 'info' | 'warn' | 'bad' | 'off'; line: string; cta?: string; to: string } {
  const now = services.now(), open = now >= p.selectOpensAt;
  switch (p.status) {
    case 'held': return { tag: 'দেখা হচ্ছে', tone: 'info', line: 'AI নিশ্চিত নয়, আমরা দেখছি', to: `/post-status/${p.id}` };
    case 'needs_change': return { tag: 'বদলাতে হবে', tone: 'warn', line: 'একটু ঠিক করলেই প্রকাশ হবে', cta: 'ঠিক করুন', to: `/post-status/${p.id}` };
    case 'rejected': return { tag: 'প্রকাশ হয়নি', tone: 'bad', line: 'কারণ দেখুন', to: `/post-status/${p.id}` };
    case 'paused': return { tag: 'থামানো আছে', tone: 'off', line: 'এখন কেউ দেখছে না', to: `/my-post/${p.id}` };
    case 'expired': return { tag: 'মেয়াদ শেষ', tone: 'off', line: '১৪ দিনে কেউ চাননি', cta: 'আবার চালু করুন', to: `/my-post/${p.id}` };
    case 'reserved': return { tag: 'বাছাই হয়েছে', tone: 'ok', line: `${dateOfBn(p.pickupBy!)} মধ্যে নিতে আসবেন`, cta: 'দেখা করার কাজ', to: `/handover/${p.id}` };
    case 'given': return { tag: 'উত্তরের অপেক্ষা', tone: 'info', line: 'গ্রহীতা এখনো জানাননি', to: `/given-status/${p.id}` };
    case 'completed': return { tag: 'দেওয়া হয়েছে', tone: 'ok', line: 'নতুন হাতে পৌঁছেছে', to: `/given-status/${p.id}` };
    default: return p.requestCount ? { tag: `${bn(p.requestCount)}টি অনুরোধ`, tone: open ? 'ok' : 'info', line: open ? 'এখন একজনকে বেছে নিতে পারবেন' : `${whenBn(p.selectOpensAt, now)} বাছাই খুলবে`, cta: open ? 'অনুরোধ দেখে বাছাই করুন' : undefined, to: open ? `/choose/${p.id}` : `/my-post/${p.id}` } : { tag: 'চালু আছে', tone: 'ok', line: 'এখনো কেউ চাননি', to: `/my-post/${p.id}` };
  }
}
export function MyPost({ p }: { p: Post }) {
  const st = postState(p);
  return (
    <Card style={{ padding: 12 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={p.title} onPress={() => router.push(['held', 'needs_change', 'rejected', 'given', 'completed', 'reserved'].includes(p.status) ? st.to : `/my-post/${p.id}`)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Photo src={p.photos[0]} style={{ width: 80, height: 80, borderRadius: 14 }} /><View style={{ flex: 1, alignItems: 'flex-start', gap: 4 }}><T v="bodyStrong" lines={1}>{p.title}</T><Tag text={st.tag} tone={st.tone} icon={st.tone === 'ok' && p.status === 'live' ? 'users' : undefined} /><T v="small" c={color.text2}>{st.line}</T></View><Icon name="chevRight" size={20} c={color.text2} /></Pressable>
      {st.cta && <Btn title={st.cta} onPress={() => router.push(st.to)} kind={p.status === 'expired' ? 'secondary' : 'primary'} />}
    </Card>
  );
}
function Hero({ first, onPress }: { first: boolean; onPress: () => void }) {
  return (
    <View style={s.hero}><Rings box="40 520 340 230" boost={2.2} />
      <T v="h2" c={color.onBrand}>{first ? 'প্রথম জিনিসটি দিন' : 'নতুন কিছু দিতে চান?'}</T><T v="small" c={color.onBrand}>{first ? 'অব্যবহৃত ল্যাপটপ, বই বা টেবিল কারো পড়াশোনায় কাজে লাগতে পারে।' : 'ছবি তুলুন, বিবরণ AI লিখে দেবে'}</T>
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.heroBtn, pressed && { opacity: 0.85 }]}><Icon name="camera" size={20} c={color.textBrand} /><T v="button" c={color.textBrand}>ছবি তুলে পোস্ট করুন</T></Pressable></View>
  );
}
/** The donor's side: new post, then every post with its next step. */
export function Giving({ me }: { me?: User | null }) {
  const mine = useQuery(async () => (me ? services.posts.mine() : []), [me?.id]), hidden = useHidden();
  if (me === undefined || mine.loading) return <><Skeleton h={180} r={20} /><Skeleton h={110} r={16} /><Skeleton h={110} r={16} /></>;
  if (mine.error && !mine.data?.length) return <ProblemCard error={mine.error} retry={mine.retry} />;
  const posts = mine.data ?? [], thanks = `thanks:${me?.id}:${me?.given}`;
  if (!posts.length) return <><Hero first onPress={() => startPost(me)} /><Card><T v="bodyStrong">যেভাবে হবে</T><Num n="১">ছবি তুলুন</Num><Num n="২">AI বিবরণ লিখবে, আপনি দেখে নেবেন</Num><Num n="৩">অনুরোধ থেকে নিজেই একজনকে বেছে নিন</Num></Card></>;
  const live = posts.filter((p) => !['completed', 'expired', 'rejected'].includes(p.status));
  return (
    <>
      {!!me?.given && !hidden.includes(thanks) && <Strip icon="heart" text={`আপনার দেওয়া ${bn(me.given)}টি জিনিস নতুন হাতে পৌঁছেছে`} onClose={() => hide(thanks)} />}
      <Hero first={false} onPress={() => startPost(me)} />
      <View style={s.section}><T v="h3" role="header">আমার দান</T><T v="caption" c={color.text2}>{bn(live.length)}টি চলছে</T></View>
      {posts.map((p) => <MyPost key={p.id} p={p} />)}
    </>
  );
}
const s = StyleSheet.create({ hero: { backgroundColor: color.brandStrong, borderRadius: 20, padding: 20, gap: 6, overflow: 'hidden' }, heroBtn: { marginTop: 10, alignSelf: 'flex-start', minHeight: fit(46), borderRadius: 999, paddingHorizontal: 20, flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: color.surface }, section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' } });
