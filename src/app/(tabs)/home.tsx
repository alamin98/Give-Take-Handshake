import { useDeferredValue, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Icon, LogoMark } from '@/components/Icon';
import { PostCard } from '@/components/PostCard';
import { ShareSheet } from '@/components/ShareSheet';
import { Avatar, Btn, Card, Chip, Circle, H, Num, P, Photo, Pick, ProblemCard, Screen, Sheet, Skeleton, T, Tag, Row } from '@/components/ui';
import { AREAS, CATEGORIES, CONDITIONS, shortTitle } from '@/lib/labels';
import { bn, dateOfBn, whenBn } from '@/lib/bn';
import { Category, Condition, Post, services, User } from '@/services';
import { NO_FILTER, resetDraft, setFilter, setMode, useFilter, useMode } from '@/state/draft';
import { toast } from '@/state/toast';
import { useMe, useQuery } from '@/state/useQuery';
import { color, font, type } from '@/theme/tokens';

/** Five quick taps on the logo or avatar open the demo menu. */
function useSecretTap() { const n = useRef({ c: 0, t: 0 }); return () => { const t = Date.now(); n.current = { c: t - n.current.t < 600 ? n.current.c + 1 : 1, t }; if (n.current.c >= 5 && services.demo) { n.current.c = 0; router.push('/demo'); } }; }

function Header({ me }: { me?: User | null }) {
  const secret = useSecretTap(), f = useFilter(); const [open, setOpen] = useState(false);
  const mode = useMode();
  return (
    <View style={s.header}>
      <Pressable accessibilityLabel="Handshake" onPress={secret} style={{ flex: 1, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        {me ? <><Avatar name={me.name} /><View style={{ flex: 1 }}><T v="bodyStrong" lines={1}>{me.name}</T><View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Icon name={mode === 'give' ? 'heart' : 'shield'} size={14} c={color.textBrand} /><T v="caption" c={color.textBrand} lines={1}>{mode === 'give' ? (me.given ? `${bn(me.given)}টি জিনিস দিয়েছেন` : 'স্বাগতম') : me.idStatus === 'approved' ? 'যাচাই করা' : 'আইডি যাচাই বাকি'}</T></View></View></>
          : <View style={{ alignItems: 'center' }}><LogoMark width={46} /><T v="caption" style={{ fontFamily: font.en }}>Handshake</T></View>}
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`এলাকা ${f.area}, বদলান`} onPress={() => setOpen(true)} style={s.area}><Icon name="pin" size={18} c={color.textBrand} /><T v="small">{f.area}, ঢাকা</T><Icon name="chevDown" size={16} /></Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title="কোন এলাকা?"><P>এখন শুধু মিরপুর আর পাশের এলাকায় চালু আছে।</P>{AREAS.map((a) => <Row key={a} icon="pin" title={`${a}, ঢাকা`} onPress={() => { setFilter({ area: a }); setOpen(false); }} right={a === f.area ? <Icon name="check" c={color.textBrand} /> : undefined} />)}</Sheet>
    </View>
  );
}
function Toggle() {
  const m = useMode();
  return <View accessibilityRole="tablist" style={s.toggle}>{(['want', 'give'] as const).map((k) => { const a = m === k, c = a ? color.textBrand : color.text2; return <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: a }} onPress={() => setMode(k)} style={[s.seg, a && s.segOn]}><Icon name={k === 'want' ? 'box' : 'gift'} size={20} c={c} /><T v="bodyStrong" c={c}>{k === 'want' ? 'নিতে চাই' : 'দিতে চাই'}</T></Pressable>; })}</View>;
}

export default function Home() {
  const { data: me } = useMe(); const mode = useMode();
  if (me?.suspended) return <Suspended />;
  return <Screen header={<View style={{ paddingHorizontal: 16, gap: 10, paddingBottom: 6 }}><Header me={me} /><Toggle /></View>} refreshKey={mode}>{mode === 'want' ? <Want me={me} /> : <Give me={me} />}</Screen>;
}
function Suspended() {
  return <Screen center cta={<><Btn title="আপিল করুন" onPress={() => router.push('/appeal?what=suspended')} /><Btn kind="ghost" title="নিয়মগুলো পড়ুন" onPress={() => router.push('/rules')} /></>}><Circle icon="info" tone="warn" /><H center>অ্যাকাউন্ট এখন স্থগিত</H><P center>আমরা রিপোর্ট দেখে এই সিদ্ধান্ত নিয়েছি।</P><Card style={{ alignSelf: 'stretch' }}><Row icon="flag" tone="bad" title="কারণ: জিনিসের বদলে টাকা চাওয়া" sub="২টি রিপোর্ট মিলিয়ে দেখা হয়েছে" /><Row icon="clock" tone="info" title="আপিলের সময় ৭ দিন" /></Card></Screen>;
}

function Want({ me }: { me?: User | null }) {
  const f = useFilter(); const [text, setText] = useState(''); const q = useDeferredValue(text);
  const [filterOpen, setFilterOpen] = useState(false), [focus, setFocus] = useState(false); const [share, setShare] = useState<Post | null>(null); const [menu, setMenu] = useState<Post | null>(null);
  const feed = useQuery(() => services.posts.feed({ text: q, area: f.area, nearby: f.nearby, categories: f.categories as Category[], conditions: f.conditions as Condition[] }), [q, f]);
  const mine = useQuery(async () => (me ? services.requests.mine() : []), [me?.id]);
  const picked = mine.data?.find((r) => ['selected', 'given'].includes(r.status));
  const active = f.conditions.length + (f.nearby ? 0 : 1);
  return (
    <>
      {me === null && <View style={[s.banner, { borderWidth: 1, borderColor: color.border }]}><Icon name="user" c={color.textBrand} /><View style={{ flex: 1 }}><T v="smallStrong">আপনি লগইন করেননি</T><T v="small" c={color.text2}>জিনিস নিতে বা দিতে লগইন করুন</T></View><Btn small title="লগইন" onPress={() => router.push('/login?intent=want')} /></View>}
      {picked && <Pressable accessibilityRole="button" onPress={() => router.push(picked.status === 'given' ? `/received/${picked.id}` : `/selected/${picked.id}`)} style={s.banner}><Icon name="gift" c={color.textBrand} /><View style={{ flex: 1 }}><T v="smallStrong">{picked.status === 'given' ? `${shortTitle(picked.post.title)} হাতে পেয়েছেন?` : 'আপনি বাছাই হয়েছেন!'}</T><T v="small" c={color.text2}>{picked.status === 'given' ? 'দাতা বলেছেন দিয়ে দিয়েছেন' : `${shortTitle(picked.post.title)} · ${dateOfBn(picked.post.pickupBy!)} মধ্যে নিন`}</T></View><T v="smallStrong" c={color.textBrand}>দেখুন</T></Pressable>}
      <View style={[s.search, focus && { borderColor: color.borderBrand, boxShadow: `0px 0px 0px 1px ${color.borderBrand}` }]}><Icon name="search" size={20} c={color.text2} /><TextInput onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} value={text} onChangeText={setText} placeholder="ল্যাপটপ, বই, টেবিল খুঁজুন…" placeholderTextColor={color.text3} accessibilityLabel="জিনিস খুঁজুন" returnKeyType="search" style={[type.body, s.searchInput]} />
        {!!text && <Pressable accessibilityLabel="মুছুন" accessibilityRole="button" onPress={() => setText('')} style={{ padding: 8 }}><Icon name="x" size={18} c={color.text2} /></Pressable>}
        <Pressable accessibilityRole="button" accessibilityLabel="ফিল্টার" onPress={() => setFilterOpen(true)} style={s.filter}><Icon name="sliders" size={20} c={color.onBrand} /><T v="bodyStrong" c={color.onBrand}>ফিল্টার{active ? ` ${bn(active)}` : ''}</T></Pressable></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        <Chip label="সব" icon="grid" on={!f.categories.length} onPress={() => setFilter({ categories: [] })} />
        {CATEGORIES.map((c) => <Chip key={c.id} label={c.label} icon={c.icon} on={f.categories.includes(c.id)} onPress={() => setFilter({ categories: f.categories.includes(c.id) && f.categories.length === 1 ? [] : [c.id] })} />)}
      </ScrollView>
      <View style={s.section}><T v="h3" role="header">{q ? 'খোঁজার ফল' : 'আপনার কাছাকাছি'}</T>{feed.data && <T v="small" c={color.text2}>{bn(feed.data.length)}টি জিনিস</T>}</View>
      {feed.error && !feed.data ? <ProblemCard error={feed.error} retry={feed.retry} /> : feed.loading ? <><Skeleton h={360} r={16} /><Skeleton h={360} r={16} /></>
        : feed.data!.length === 0 ? <View style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}><Circle icon="search" tone="brand" /><H center>{q ? `“${q}” এখন নেই` : 'এমন কিছু এখন নেই'}</H><P center>{f.area} এলাকায় কেউ পোস্ট করলে আপনাকে জানাতে পারি।</P><Btn title="এলে জানান" onPress={async () => { if (!me) return router.push('/login?intent=want'); await services.notices.remind(q); toast('এলে নোটিফিকেশনে জানাব'); }} /><Btn kind="secondary" title={f.nearby ? 'সব জিনিস দেখুন' : 'পাশের এলাকাও দেখুন'} onPress={() => { setText(''); setFilter({ ...NO_FILTER, area: f.area }); }} /></View>
          : feed.data!.map((p) => <PostCard key={p.id} post={p} onShare={() => setShare(p)} onMenu={p.donorId === me?.id ? undefined : () => setMenu(p)} />)}
      <FilterSheet open={filterOpen} onClose={() => setFilterOpen(false)} />
      <ShareSheet post={share} onClose={() => setShare(null)} />
      <Sheet open={!!menu} onClose={() => setMenu(null)} title={menu?.title}><Row icon="share" title="শেয়ার করুন" onPress={() => { const m = menu; setMenu(null); setShare(m); }} /><Row icon="flag" tone="bad" title="রিপোর্ট করুন" onPress={() => { const m = menu!; setMenu(null); router.push(me ? `/report?post=${m.id}&user=${m.donorId}&name=${m.donorName}` : '/login?intent=want'); }} /><Row icon="x" tone="off" title={`${menu?.donorName ?? ''}কে ব্লক করুন`} onPress={() => { const m = menu!; setMenu(null); router.push(me ? `/block?user=${m.donorId}&name=${m.donorName}` : '/login?intent=want'); }} /></Sheet>
    </>
  );
}
function FilterSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const f = useFilter();
  const count = useQuery(async () => (open ? (await services.posts.feed({ area: f.area, nearby: f.nearby, categories: f.categories as Category[], conditions: f.conditions as Condition[] })).length : 0), [open, f]);
  const flip = (l: string[], v: string) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);
  return (
    <Sheet open={open} onClose={onClose}>
      <View style={s.section}><H>ফিল্টার</H><Btn small kind="ghost" title="রিসেট" onPress={() => setFilter({ ...NO_FILTER, area: f.area })} /></View>
      <T v="small">এলাকা</T><Pick options={AREAS} value={f.area} onChange={(a) => setFilter({ area: a })} />
      <Pressable accessibilityRole="switch" accessibilityState={{ checked: f.nearby }} onPress={() => setFilter({ nearby: !f.nearby })} style={[s.section, { minHeight: 44 }]}><T v="small" style={{ flex: 1 }}>পাশের এলাকার জিনিসও দেখাও</T><View style={[s.switch, f.nearby && { backgroundColor: color.brandStrong, alignItems: 'flex-end' }]}><View style={s.knob} /></View></Pressable>
      <T v="small">ক্যাটাগরি</T><Pick options={CATEGORIES} value={f.categories as Category[]} onChange={(c) => setFilter({ categories: flip(f.categories, c) })} />
      <T v="small">জিনিসের অবস্থা</T><Pick options={CONDITIONS} value={f.conditions as Condition[]} onChange={(c) => setFilter({ conditions: flip(f.conditions, c) })} />
      <Btn title={count.data === undefined ? 'দেখুন' : count.data ? `${bn(count.data)}টি জিনিস দেখুন` : 'কিছু পাওয়া যায়নি'} onPress={onClose} />
    </Sheet>
  );
}

export const startPost = (me?: User | null) => { resetDraft(); router.push(!me ? '/login?intent=give' : !me.phone ? '/phone?intent=give' : '/post/new'); };
function Give({ me }: { me?: User | null }) {
  const mine = useQuery(async () => (me ? services.posts.mine() : []), [me?.id]);
  if (me === undefined || mine.loading) return <><Skeleton h={90} r={16} /><Skeleton h={150} r={16} /><Skeleton h={150} r={16} /></>;
  if (mine.error && !mine.data) return <ProblemCard error={mine.error} retry={mine.retry} />;
  const posts = mine.data ?? [];
  if (!posts.length) return (
    <View style={{ alignItems: 'center', gap: 14, paddingTop: 20 }}><Circle icon="gift" tone="brand" /><H center>প্রথম জিনিসটি দিন</H><P center>অব্যবহৃত ল্যাপটপ, বই বা টেবিল কারো পড়াশোনায় কাজে লাগতে পারে।</P>
      <Card style={{ alignSelf: 'stretch' }}><Num n="১">ছবি তুলুন</Num><Num n="২">AI বিবরণ লিখবে, আপনি দেখে নেবেন</Num><Num n="৩">অনুরোধ থেকে নিজেই একজনকে বেছে নিন</Num></Card><Btn title="ছবি তুলে শুরু করুন" onPress={() => startPost(me)} /></View>);
  const live = posts.filter((p) => !['completed', 'expired', 'rejected'].includes(p.status));
  return (
    <>
      {!!me?.given && <View style={[s.banner, { padding: 16 }]}><View style={s.heart}><Icon name="heart" c={color.textBrand} /></View><View style={{ flex: 1 }}><T v="bodyStrong">আপনার দেওয়া {bn(me.given)}টি জিনিস নতুন হাতে পৌঁছেছে</T><T v="small" c={color.text2}>ধন্যবাদ, এভাবেই মানুষ পাশে থাকে</T></View></View>}
      <Card><View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><View style={[s.heart, { backgroundColor: color.brandSubtle }]}><Icon name="camera" c={color.textBrand} /></View><View style={{ flex: 1 }}><T v="h3">নতুন কিছু দিতে চান?</T><T v="small" c={color.text2}>ছবি তুলুন, বিবরণ AI লিখে দেবে</T></View></View><Btn title="ছবি তুলে পোস্ট করুন" onPress={() => startPost(me)} /></Card>
      <View style={s.section}><T v="h3" role="header">আমার পোস্ট</T><T v="small" c={color.text2}>{bn(live.length)}টি চলছে</T></View>
      {posts.map((p) => <MyPost key={p.id} p={p} />)}
    </>
  );
}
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
function MyPost({ p }: { p: Post }) {
  const st = postState(p);
  return (
    <Card style={{ padding: 12 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={p.title} onPress={() => router.push(['held', 'needs_change', 'rejected', 'given', 'completed', 'reserved'].includes(p.status) ? st.to : `/my-post/${p.id}`)} style={{ flexDirection: 'row', gap: 12 }}><Photo src={p.photos[0]} style={{ width: 72, height: 72, borderRadius: 12 }} /><View style={{ flex: 1, alignItems: 'flex-start', gap: 4 }}><T v="bodyStrong" lines={1}>{p.title}</T><Tag text={st.tag} tone={st.tone} icon={st.tone === 'ok' && p.status === 'live' ? 'users' : undefined} /><T v="small" c={color.text2}>{st.line}</T></View></Pressable>
      {st.cta && <Btn title={st.cta} onPress={() => router.push(st.to)} kind={p.status === 'expired' ? 'secondary' : 'primary'} />}
    </Card>
  );
}
const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, paddingTop: 6 }, area: { flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, borderRadius: 999, paddingHorizontal: 12, minHeight: 44 },
  toggle: { flexDirection: 'row', backgroundColor: color.subtle, borderRadius: 999, padding: 4, borderWidth: 1, borderColor: color.border }, seg: { flex: 1, minHeight: 44, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 999 }, segOn: { backgroundColor: color.surface, boxShadow: '0px 1px 2px rgba(18,23,23,0.12)' },
  banner: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: color.brandSubtle, borderRadius: 14, padding: 12 }, heart: { width: 48, height: 48, borderRadius: 24, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, borderRadius: 14, paddingLeft: 14, paddingRight: 4, minHeight: 54 }, searchInput: { flex: 1, minWidth: 0, color: color.text, paddingVertical: 6, outlineStyle: 'none' } as object, filter: { flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: color.brandStrong, borderRadius: 12, paddingHorizontal: 12, minHeight: 46 },
  section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, switch: { width: 48, height: 28, borderRadius: 14, backgroundColor: color.borderStrong, padding: 3, alignItems: 'flex-start' }, knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: color.surface },
});
