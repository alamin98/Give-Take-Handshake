import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Icon } from '@/components/Icon';
import { Btn, Card, H, Note, Pick, Screen, Stepper, T } from '@/components/ui';
import { bn } from '@/lib/bn';
import { setDraft, useDraft } from '@/state/draft';
import { color } from '@/theme/tokens';

const DAYS = ['3', '5', '7', '14'] as const, TIMES = ['সকাল', 'দুপুর', 'বিকেল', 'সন্ধ্যা'];
export default function When() {
  const d = useDraft();
  return (
    <Screen title="এলাকা ও সময়" cta={<Btn disabled={!d.times.length} title="পোস্টটা দেখে নিন" onPress={() => router.push('/post/preview')} />}>
      <Stepper at={3} of={3} text="ধাপ ৩/৩ · এলাকা ও সময়" /><H>কোথা থেকে নিতে আসবে?</H>
      <T v="small">এলাকা</T><Pressable accessibilityRole="button" accessibilityLabel={`এলাকা ${d.area}, বদলান`} onPress={() => router.push('/area?for=post')}><Card style={{ flexDirection: 'row', alignItems: 'center', borderColor: color.borderStrong, borderRadius: 12 }}><Icon name="pin" size={20} c={color.textBrand} /><T style={{ flex: 1 }}>{d.area}</T><T v="bodyStrong" c={color.textBrand}>মানচিত্রে বদলান</T></Card></Pressable>
      <Note tone="brand">সঠিক ঠিকানা অ্যাপে দেখানো হয় না। দেখা করার জায়গা ফোনে ঠিক করবেন।</Note>
      <View><T v="bodyStrong">কত দিনের মধ্যে নিয়ে যেতে হবে?</T><T v="small" c={color.text2}>বাছাইয়ের দিন থেকে গোনা হবে</T></View><Pick options={DAYS.map((x) => ({ id: x, label: `${bn(x)} দিন` }))} value={String(d.pickupDays) as (typeof DAYS)[number]} onChange={(v) => setDraft({ pickupDays: +v })} />
      <View><T v="bodyStrong">কখন নিতে এলে সুবিধা?</T><T v="small" c={color.text2}>একটির বেশি বাছা যায়</T></View><Pick options={TIMES} value={d.times} onChange={(v) => setDraft({ times: d.times.includes(v) ? d.times.filter((x) => x !== v) : TIMES.filter((x) => x === v || d.times.includes(x)) })} />
      <Note tone="warn">কেউ টাকা চাইলে দেবেন না, আপনিও টাকা চাইবেন না। এখানে সব বিনামূল্যে।</Note>
    </Screen>
  );
}
