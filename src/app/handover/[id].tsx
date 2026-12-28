import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { reach, Contact, SAFE } from '@/components/Contact';
import { AiBadge, AiNote, Bar, Btn, Card, Chip, Chips, Input, Label, Loading, Note, Pick, Problem, Row, Screen, Sheet, T } from '@/components/ui';
import { bn, DAY, dateBn, dayBn, HOUR } from '@/lib/bn';
import { theItem } from '@/lib/labels';
import { services } from '@/services';
import { useQuery } from '@/state/useQuery';
import { color } from '@/theme/tokens';

const NO_SHOW_AFTER = 3 * DAY, CLOCKS = ['সকাল ১০টা', 'বিকেল ৪টা', 'সন্ধ্যা ৬টা'] as const;
/** D9 and D9.1. */
export default function Handover() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, retry } = useQuery(async () => { const post = await services.posts.get(id); return { post, who: post.selectedRequestId ? await services.handover.contact(id) : null, r: post.selectedRequestId ? await services.requests.get(post.selectedRequestId) : null }; }, [id]);
  const [open, setOpen] = useState(false), [day, setDay] = useState('কাল'), [clock, setClock] = useState<(typeof CLOCKS)[number]>('বিকেল ৪টা'), [own, setOwn] = useState<string>();
  if (loading) return <Loading title="হস্তান্তর" />;
  if (!data) return <Problem title="হস্তান্তর" error={error} retry={retry} />;
  const { post, who, r } = data;
  if (!who || !r || post.status !== 'reserved') return <Screen title="হস্তান্তর" cta={<Btn title="পোস্টের অবস্থা দেখুন" onPress={() => router.replace(['given', 'completed'].includes(post.status) ? `/given-status/${id}` : `/my-post/${id}`)} />}><Note>এই পোস্টে এখন দেখা করার কিছু নেই।</Note></Screen>;
  const now = services.now(), start = post.pickupBy! - post.pickupDays * DAY, canNoShow = now >= start + NO_SHOW_AFTER, first = who.name.split(' ')[0], daysLeft = Math.max(0, Math.ceil((post.pickupBy! - now) / DAY)), wait = Math.ceil((start + NO_SHOW_AFTER - now) / HOUR);
  const days = ['আজ', 'কাল', dayBn(now + 2 * DAY), dayBn(now + 3 * DAY)], at = clock.replace(/টা$/, 'টায়');
  const msg = own ?? `আসসালামু আলাইকুম, আমি ${post.donorName}। Handshake-এ ${theItem(post.title)} আপনাকে দিচ্ছি। ${day} ${at} ${post.area.replace(', ঢাকা', '')} মেট্রো স্টেশনের সামনে নিতে আসতে পারবেন?`;
  return (
    <Screen title="হস্তান্তর" cta={<><T v="small" center c={color.text2}>জিনিস হাতে দেওয়া হলে “দিয়েছি” চাপুন</T><Btn title="দিয়েছি" onPress={() => router.push(`/given/${id}`)} /><Btn kind="secondary" disabled={!canNoShow} title={canNoShow ? 'আসেননি' : `আসেননি · ${wait > 48 ? `${bn(Math.ceil(wait / 24))} দিন` : `${bn(wait)} ঘণ্টা`} পর চাপা যাবে`} onPress={() => router.push(`/no-show/${id}`)} /></>}>
      <Note tone="ok">আপনি {first}কে বেছে নিয়েছেন। বাকিদের জানিয়ে দেওয়া হয়েছে।</Note>
      {r.numberProblem && <Note icon="phone">{first}কে নম্বর মিলিয়ে নিতে বলা হয়েছে। উত্তর এলে জানাব।</Note>}
      <Contact name={who.name} sub={`${r.who} · ${who.area}`} phone={who.phone} onMessage={() => setOpen(true)} onWrong={() => router.push(`/wrong-number/${id}`)} report={`/report?user=${r.userId}&name=${first}&post=${id}`} />
      <AiNote title="AI মেসেজ লিখে রেখেছে" footer={<Chips><Chip icon="sparkle" label="সময় বদলে পাঠান" onPress={() => setOpen(true)} /></Chips>}>“{msg}”</AiNote>
      <Card><Row icon="clock" title={`${dayBn(post.pickupBy!)}, ${dateBn(post.pickupBy!)}`} sub="নিতে আসার শেষ দিন" /><Bar value={(now - start) / (post.pickupDays * DAY)} /><T v="small" c={color.text2}>{bn(daysLeft)} দিন বাকি</T></Card>
      <Note tone="warn">{SAFE}</Note><Btn kind="ghost" title="দান বাতিল করুন" onPress={() => router.push(`/cancel/${id}`)} />
      <Sheet open={open} onClose={() => setOpen(false)} title="সময় ঠিক করার মেসেজ"><T v="small">কোন দিন?</T><Pick options={days} value={day} onChange={(v) => { setDay(v); setOwn(undefined); }} /><T v="small">কখন?</T><Pick options={CLOCKS} value={clock} onChange={(v) => { setClock(v); setOwn(undefined); }} /><Label right={<AiBadge text="AI লিখেছে" />}>মেসেজ</Label><Input multi value={msg} onChangeText={setOwn} accessibilityLabel="মেসেজ" /><Btn title="SMS-এ পাঠান" onPress={() => { setOpen(false); reach('sms', who.phone, msg); }} /><Btn kind="secondary" title="WhatsApp-এ পাঠান" onPress={() => { setOpen(false); reach('whatsapp', who.phone, msg); }} /></Sheet>
    </Screen>
  );
}
