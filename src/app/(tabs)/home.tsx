import { useDeferredValue, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useIsFocused } from 'expo-router';
import { Giving } from '@/components/Giving';
import { HomeHeader } from '@/components/HomeHeader';
import { Icon, IconName } from '@/components/Icon';
import { PostCard } from '@/components/PostCard';
import { ShareSheet } from '@/components/ShareSheet';
import { Btn, Card, Circle, Dialog, H, P, Pick, ProblemCard, Row, Screen, Sheet, Skeleton, Strip, T, typed } from '@/components/ui';
import { bn, DAY, dateOfBn } from '@/lib/bn';
import { CATEGORIES, CONDITIONS, shortTitle, theItem } from '@/lib/labels';
import { Category, Condition, FeedQuery, Post, services, User } from '@/services';
import { Filter, hide, NO_FILTER, setFilter, useFilter, useHidden, useMode } from '@/state/draft';
import { toast } from '@/state/toast';
import { useMe, useQuery } from '@/state/useQuery';
import { color, shadowSm, type } from '@/theme/tokens';

/** V3.3. A receiver sees things to take, a donor sees what they give. The choice is made on the welcome page and changed from the profile. */
export default function Home() {
  const { data: me, error, retry } = useMe(); const mode = useMode();
  if (me?.suspended) return <Suspended />;
  return <Screen header={<HomeHeader me={me} />} refreshKey={mode}>{mode === 'want' ? <Want me={me} /> : error && me === undefined ? <ProblemCard error={error} retry={retry} /> : <Giving me={me} />}</Screen>;
}
function Suspended() {
  return <Screen center cta={<><Btn title="আপিল করুন" onPress={() => router.push('/appeal?what=suspended')} /><Btn kind="ghost" title="নিয়মগুলো পড়ুন" onPress={() => router.push('/rules')} /></>}><Circle icon="info" tone="warn" /><H center>অ্যাকাউন্ট এখন স্থগিত</H><P center>আমরা রিপোর্ট দেখে এই সিদ্ধান্ত নিয়েছি।</P><Card style={{ alignSelf: 'stretch' }}><Row icon="flag" tone="bad" title="কারণ: জিনিসের বদলে টাকা চাওয়া" sub="২টি রিপোর্ট মিলিয়ে দেখা হয়েছে" /><Row icon="clock" tone="info" title="আপিলের সময় ৭ দিন" /></Card></Screen>;
}
/** Being chosen is shown once as a pop-up. After that only short reminders, and each can be closed. */
function News({ me }: { me?: User | null }) {
  const mine = useQuery(async () => (me ? services.requests.mine() : []), [me?.id]), hidden = useHidden(), here = useIsFocused();
  const r = mine.data?.find((x) => ['selected', 'given'].includes(x.status));
  if (!r) return null;
  const once = `chosen:${r.id}`, last = `last:${r.id}`, got = `got:${r.id}`, num = `num:${r.id}`, left = Math.max(0, Math.ceil(((r.post.pickupBy ?? 0) - services.now()) / DAY)), name = shortTitle(r.post.title);
  if (r.status === 'given') return hidden.includes(got) ? null : <Strip icon="gift" text={`${name} হাতে পেয়েছেন?`} action="জানান" onPress={() => router.push(`/received/${r.id}`)} onClose={() => hide(got)} />;
  if (r.numberProblem && !hidden.includes(num)) return <Strip icon="phone" text="দাতা ফোনে পাচ্ছেন না" action="নম্বর দেখুন" onPress={() => router.push(`/fix-phone/${r.id}`)} onClose={() => hide(num)} />;
  if (!hidden.includes(once)) return <Dialog open={here} onClose={() => hide(once)} icon="gift" title="আপনি বাছাই হয়েছেন!" text={`${theItem(r.post.title)} ${dateOfBn(r.post.pickupBy!)} মধ্যে গিয়ে নিন।`} foot="পরে “অনুরোধ” ট্যাবে পাবেন"><Btn title="বিস্তারিত দেখুন" onPress={() => { hide(once); router.push(`/selected/${r.id}`); }} /><Btn kind="ghost" title="পরে দেখব" onPress={() => hide(once)} /></Dialog>;
  if (left <= 2 && !hidden.includes(last)) return <Strip icon="clock" text={left ? `${name} নিতে আর ${bn(left)} দিন বাকি` : `${name} নেওয়ার আজই শেষ দিন`} action="দেখুন" onPress={() => router.push(`/selected/${r.id}`)} onClose={() => hide(last)} />;
  return null;
}
const query = (f: Filter): FeedQuery => ({ area: f.area, maxKm: f.maxKm, sort: f.sort, categories: f.categories as Category[], conditions: f.conditions as Condition[] });

function Want({ me }: { me?: User | null }) {
  const f = useFilter(); const [text, setText] = useState(''), q = useDeferredValue(text), [filterOpen, setFilterOpen] = useState(false), [focus, setFocus] = useState(false), [share, setShare] = useState<Post | null>(null);
  const feed = useQuery(() => services.posts.feed({ ...query(f), text: q }), [q, f]);
  const active = f.conditions.length + (f.maxKm === NO_FILTER.maxKm ? 0 : 1) + (f.categories.length > 1 ? 1 : 0), one = f.categories.length === 1 ? CATEGORIES.find((c) => c.id === f.categories[0]) : undefined;
  const tile = (label: string, icon: IconName, on: boolean, onPress: () => void) => <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={label} onPress={onPress} style={s.cat}><View style={[s.tile, on && { backgroundColor: color.brandStrong }]}><Icon name={icon} size={24} c={on ? color.onBrand : color.textBrand} /></View><T v="caption" lines={1} c={on ? color.textBrand : color.text}>{label}</T></Pressable>;
  return (
    <>
      <View style={[s.search, focus && { boxShadow: `0px 0px 0px 2px ${color.borderBrand}` }]}><Icon name="search" size={20} c={color.text2} /><TextInput onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} value={text} onChangeText={setText} placeholder="কী খুঁজছেন?" placeholderTextColor={color.text2} accessibilityLabel="জিনিস খুঁজুন" returnKeyType="search" maxFontSizeMultiplier={1.3} style={[type.body, typed(text), s.searchInput]} />
        {!!text && <Pressable accessibilityLabel="মুছুন" accessibilityRole="button" onPress={() => setText('')} style={{ padding: 10 }}><Icon name="x" size={18} c={color.text2} /></Pressable>}
        <Pressable accessibilityRole="button" accessibilityLabel={active ? `ফিল্টার, ${bn(active)}টি চালু` : 'ফিল্টার'} onPress={() => setFilterOpen(true)} style={({ pressed }) => [s.filter, pressed && { backgroundColor: color.brandPressed }]}><Icon name="sliders" size={22} c={color.onBrand} />{active > 0 && <View style={s.count}><T v="caption" style={{ lineHeight: 16 }}>{bn(active)}</T></View>}</Pressable></View>
      <News me={me} />
      <View style={s.cats}>{tile('সব', 'grid', !f.categories.length, () => setFilter({ categories: [] }))}{CATEGORIES.map((c) => tile(c.label, c.icon, f.categories.includes(c.id), () => setFilter({ categories: one?.id === c.id ? [] : [c.id] })))}</View>
      <View style={s.section}><T v="h3" role="header">{q ? 'খোঁজার ফল' : one ? one.label : 'সব জিনিস'}</T><Pressable accessibilityRole="button" accessibilityLabel={`সাজানো: ${f.sort === 'near' ? 'কাছের আগে' : 'নতুন আগে'}, বদলান`} onPress={() => setFilter({ sort: f.sort === 'near' ? 'new' : 'near' })} style={s.sort}><Icon name={f.sort === 'near' ? 'pin' : 'clock'} size={16} c={color.text2} /><T v="caption" c={color.text2}>{f.sort === 'near' ? 'কাছের আগে' : 'নতুন আগে'}</T><Icon name="swap" size={14} c={color.text2} /></Pressable></View>
      {feed.error && !feed.data ? <ProblemCard error={feed.error} retry={feed.retry} /> : feed.loading ? <><Skeleton h={340} r={20} /><Skeleton h={340} r={20} /></>
        : feed.data!.length === 0 ? <View style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}><Circle icon="search" tone="brand" /><H center>{q ? `“${q}” এখন নেই` : 'এমন কিছু এখন নেই'}</H><P center>{f.area} এলাকার কাছে কেউ পোস্ট করলে আপনাকে জানাতে পারি।</P><Btn title="এলে জানান" onPress={async () => { if (!me) return router.push('/login?intent=want'); await services.notices.remind(q); toast('এলে নোটিফিকেশনে জানাব'); }} /><Btn kind="secondary" title="সব জিনিস দেখুন" onPress={() => { setText(''); setFilter({ ...NO_FILTER, area: f.area }); }} /></View>
          : feed.data!.map((p) => <PostCard key={p.id} post={p} onShare={() => setShare(p)} />)}
      <FilterSheet open={filterOpen} onClose={() => setFilterOpen(false)} />
      <ShareSheet post={share} onClose={() => setShare(null)} />
    </>
  );
}
function FilterSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const f = useFilter();
  const count = useQuery(async () => (open ? (await services.posts.feed(query(f))).length : 0), [open, f]);
  const flip = (l: string[], v: string) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);
  return (
    <Sheet open={open} onClose={onClose}>
      <View style={s.section}><H>ফিল্টার</H><Btn small kind="ghost" title="রিসেট" onPress={() => setFilter({ ...NO_FILTER, area: f.area })} /></View>
      <Row icon="pin" title={`${f.area}, ঢাকা`} sub="মানচিত্রে বদলান" onPress={() => { onClose(); router.push('/area'); }} />
      <T v="small">কত দূর পর্যন্ত?</T><Pick options={[1, 2, 3, 5].map((k) => ({ id: String(k), label: `${bn(k)} কিমি` }))} value={String(f.maxKm)} onChange={(v) => setFilter({ maxKm: +v })} />
      <T v="small">ক্যাটাগরি</T><Pick options={CATEGORIES} value={f.categories as Category[]} onChange={(c) => setFilter({ categories: flip(f.categories, c) })} />
      <T v="small">জিনিসের অবস্থা</T><Pick options={CONDITIONS} value={f.conditions as Condition[]} onChange={(c) => setFilter({ conditions: flip(f.conditions, c) })} />
      <Btn title={count.data === undefined ? 'দেখুন' : count.data ? `${bn(count.data)}টি জিনিস দেখুন` : 'কিছু পাওয়া যায়নি'} onPress={onClose} />
    </Sheet>
  );
}
const s = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: color.surface, borderRadius: 999, padding: 4, paddingLeft: 18, minHeight: 56, ...shadowSm }, searchInput: { flex: 1, minWidth: 0, color: color.text, paddingVertical: 6, outlineStyle: 'none' } as object,
  filter: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: color.brandStrong }, count: { position: 'absolute', top: -3, right: -2, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: color.accent, alignItems: 'center', justifyContent: 'center' },
  cats: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 }, cat: { flex: 1, maxWidth: 70, alignItems: 'center', gap: 4 }, tile: { width: '100%', maxWidth: 56, aspectRatio: 1, borderRadius: 18, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center', ...shadowSm },
  section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, sort: { flexDirection: 'row', gap: 5, alignItems: 'center', minHeight: 44 },
});
