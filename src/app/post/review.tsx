import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { AiBadge, AiNote, Btn, Card, Chip, Chips, H, Input, Label, Note, Pick, Screen, Sheet, Stepper, T, Tag } from '@/components/ui';
import { bn } from '@/lib/bn';
import { CATEGORIES, CONDITIONS } from '@/lib/labels';
import { services } from '@/services';
import { setDraft, useDraft, useQuestions } from '@/state/draft';
import { toast } from '@/state/toast';
import { color } from '@/theme/tokens';

const risky = (t: string) => /01[3-9]\d|[০0]১[৩-৯]/.test(t) || /টাকা|৳|বিকাশ/.test(t);
/** D3 + D3.1. Facts the photo cannot show are asked, not written by AI. */
export default function Review() {
  const d = useDraft(), qs = useQuestions(); const [busy, setBusy] = useState(''), [voice, setVoice] = useState<{ heard: string; text: string }>(), [more, setMore] = useState(false), [extra, setExtra] = useState('');
  const run = async (how: 'shorter' | 'simpler' | 'again') => { setBusy(how); try { setDraft({ description: await services.ai.rewrite(d.description, how) }); } catch { toast('AI এখন ব্যস্ত, নিজে বদলে নিন'); } finally { setBusy(''); } };
  const speak = async () => { setBusy('voice'); try { setVoice(await services.ai.fromVoice!()); } finally { setBusy(''); } };
  const answer = (k: string, v: string) => { setDraft({ answers: { ...d.answers, [k]: v } }); if (v === 'আছে, লিখব') toast('নিচের বিবরণে সমস্যাটা লিখে দিন'); };
  const left = qs.filter((q) => !d.answers[q.id]).length, bad = risky(d.title + d.description), ok = !!d.title.trim() && !!d.description.trim() && !!d.category && !!d.condition && !left;
  const next = () => {
    const a = d.answers, bits = [a.used && `${a.used} ব্যবহার করা`, a.battery && a.battery !== 'জানি না' && `ব্যাটারি ${a.battery} চলে`, a.which && a.which !== 'অন্য' && `${a.which} পর্যায়ের বই`, a.size && `মাপ: ${a.size}`, a.problem === 'সমস্যা নেই' && 'কোনো সমস্যা নেই'].filter(Boolean).filter((x) => !d.description.includes(String(x)));
    setDraft({ description: [d.description.trim(), bits.length ? `${bits.join(', ')}।` : ''].filter(Boolean).join(' ') }); router.push('/post/when');
  };
  return (
    <Screen title="বিবরণ দেখে নিন" cta={<>{left > 0 && <T v="small" center c={color.text2}>আর {bn(left)}টি প্রশ্নের উত্তর দিন</T>}<Btn disabled={!ok} title="পরের ধাপ" onPress={next} /></>}>
      <Stepper at={2} of={3} text="ধাপ ২/৩ · বিবরণ" /><AiNote>AI শুধু ছবিতে যা দেখেছে তা লিখেছে। বাকিটা আপনি বলুন।</AiNote>
      <Label right={<AiBadge text="AI লিখেছে" />}>নাম</Label><Input value={d.title} onChangeText={(title) => setDraft({ title })} maxLength={50} accessibilityLabel="নাম" />
      <Label right={<AiBadge text="AI বেছেছে" />}>ক্যাটাগরি</Label><Pick options={CATEGORIES} value={d.category} onChange={(category) => setDraft({ category })} />
      <Label right={<AiBadge text="ছবি দেখে" />}>অবস্থা</Label><Pick options={CONDITIONS} value={d.condition} onChange={(condition) => setDraft({ condition })} />
      <Label right={<AiBadge text="AI লিখেছে" />}>বিবরণ</Label><Input multi value={d.description} onChangeText={(description) => setDraft({ description })} maxLength={400} accessibilityLabel="বিবরণ" />
      <Chips><Chip icon="sparkle" label={busy === 'shorter' ? 'লিখছে…' : 'আরও ছোট করুন'} onPress={() => run('shorter')} /><Chip icon="sparkle" label={busy === 'simpler' ? 'লিখছে…' : 'সহজ ভাষায়'} onPress={() => run('simpler')} /><Chip icon="sparkle" label={busy === 'again' ? 'লিখছে…' : 'আবার লিখুন'} onPress={() => run('again')} />{services.ai.fromVoice && <Chip icon="mic" label={busy === 'voice' ? 'শুনছে…' : 'বলে লিখুন'} onPress={speak} />}</Chips>
      {qs.length > 0 && <Card style={{ gap: 14 }}><T v="h3">ছবিতে বোঝা যায় না, আপনি বলুন</T>{qs.map((q) => <View key={q.id} style={{ gap: 8 }}><T v="small">{q.q}</T><Pick options={q.options} value={d.answers[q.id]} onChange={(v) => answer(q.id, v)} /></View>)}</Card>}
      <Label right={d.included.length ? <AiBadge text="ছবিতে পেয়েছে" /> : undefined}>সাথে যা দিচ্ছেন</Label><Chips>{d.included.map((x) => <Chip key={x} on label={x} onPress={() => setDraft({ included: d.included.filter((y) => y !== x) })} />)}<Chip icon="gift" label="যোগ করুন" onPress={() => setMore(true)} /></Chips>
      {bad ? <Note tone="warn">বিবরণে ফোন নম্বর বা টাকার কথা আছে মনে হচ্ছে। সরিয়ে দিন, নইলে পোস্ট আটকে যাবে।</Note> : <Note tone="ok">AI চেক: বিবরণে কোনো ফোন নম্বর বা টাকার কথা নেই।</Note>}
      <T v="small" c={color.text2}>AI ভুল করতে পারে। পোস্ট করার আগে একবার দেখে নিন।</T>
      <Sheet open={more} onClose={() => setMore(false)} title="সাথে আর কী দিচ্ছেন?"><Input value={extra} onChangeText={setExtra} placeholder="যেমন: ব্যাগ, মাউস" maxLength={24} /><Btn disabled={!extra.trim()} title="যোগ করুন" onPress={() => { setDraft({ included: [...new Set([...d.included, extra.trim()])] }); setExtra(''); setMore(false); }} /></Sheet>
      <Sheet open={!!voice} onClose={() => setVoice(undefined)}><H>AI ছোট আর সহজ করেছে</H><Note tone="off" icon="mic">{voice?.heard}</Note><Card style={{ borderColor: color.brandStrong, borderWidth: 2 }}><T>{voice?.text}</T><Chips><Tag tone="ok" icon="check" text="বাংলা অক্ষরে লেখা" /><Tag tone="ok" icon="check" text="সমস্যাও লেখা আছে" /></Chips></Card><T v="small" c={color.text2}>ডেমো কথা। আসল অ্যাপে আপনার কথা শুনবে।</T><Btn title="এটাই রাখুন" onPress={() => { setDraft({ description: voice!.text }); setVoice(undefined); }} /><Btn kind="secondary" title="আগের লেখাই রাখুন" onPress={() => setVoice(undefined)} /></Sheet>
    </Screen>
  );
}
