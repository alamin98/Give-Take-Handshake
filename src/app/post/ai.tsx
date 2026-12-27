import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { AiNote, Btn, Card, Photo, Row, Screen, Skeleton, Stepper, T } from '@/components/ui';
import { catOf } from '@/lib/labels';
import { AiDraft, services } from '@/services';
import { setDraft, setQuestions, useDraft } from '@/state/draft';
import { color } from '@/theme/tokens';

/** D2.1. If the free AI is busy the donor simply writes the post. */
export default function AiWriting() {
  const d = useDraft(); const [seen, setSeen] = useState<AiDraft>();
  useEffect(() => {
    let on = true;
    services.ai.describe(d.photos).then((a) => { if (!on) return; setSeen(a); setTimeout(() => { if (!on) return; setQuestions(a.questions); setDraft({ title: a.title, category: a.category, condition: a.condition, description: a.description, included: a.included, answers: {}, writtenBy: 'ai' }); router.replace('/post/review'); }, 900); })
      .catch(() => { if (on) router.replace('/post/write?busy=1'); });
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Screen title="নতুন পোস্ট" cta={<Btn kind="ghost" title="নিজে লিখব" onPress={() => router.replace('/post/write')} />}>
      <Stepper at={2} of={3} text="ধাপ ২/৩ · বিবরণ" /><View style={{ flexDirection: 'row', gap: 8 }}>{d.photos.map((x) => <Photo key={x} src={x} style={{ width: 64, height: 64, borderRadius: 10 }} />)}</View>
      <AiNote title="AI ছবি দেখে লিখছে…" footer={<View style={{ gap: 10, paddingTop: 8 }}><Skeleton h={12} /><Skeleton h={12} w="80%" /><Skeleton h={12} w="90%" /></View>}>যা দেখা যায়, শুধু তা-ই।</AiNote>
      <Card><Row icon={seen ? 'check' : 'clock'} tone={seen ? 'ok' : 'info'} title={seen ? `জিনিস চেনা হয়েছে: ${catOf(seen.category).label}` : 'জিনিস চেনা হচ্ছে'} /><Row icon={seen ? 'clock' : 'sparkle'} tone={seen ? 'info' : 'off'} title="অবস্থা দেখা হচ্ছে" /><Row icon="sparkle" tone="off" title="ছোট ও সহজ বিবরণ লেখা হবে" /></Card>
      <T v="small" center c={color.text2}>সাধারণত ৫ সেকেন্ড লাগে</T>
    </Screen>
  );
}
