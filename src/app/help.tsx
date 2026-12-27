import { router } from 'expo-router';
import { Btn, Card, H, Row, Screen, T } from '@/components/ui';
import { color } from '@/theme/tokens';

const QA = [['জিনিস পেতে কত দিন লাগে?', 'পোস্টের ২৪ ঘণ্টা পর দাতা বাছাই করতে পারেন। বাছাই হলে সাধারণত ৭ দিনের মধ্যে নিতে হয়।'], ['কেউ টাকা চাইলে কী করব?', 'দেবেন না। পোস্ট বা দেখা করার পাতায় “রিপোর্ট করুন” চাপুন।'], ['নম্বর ভুল হলে?', 'প্রোফাইল থেকে নম্বর বদলান। বাছাই হয়ে থাকলে দাতা নতুন নম্বরই দেখবেন।'], ['আইডি কেন লাগে?', 'কেউ যেন বারবার জিনিস নিয়ে বিক্রি করতে না পারে। যাচাইয়ের পর ছবি মুছে ফেলা হয়।']];
export default function Help() {
  return <Screen title="সাহায্য"><H>কী জানতে চান?</H>{QA.map(([q, a]) => <Card key={q} style={{ gap: 4 }}><T v="bodyStrong">{q}</T><T c={color.text2}>{a}</T></Card>)}<Card><Row icon="flag" tone="bad" title="অভিযোগ জানান" sub="খারাপ ব্যবহার, টাকা চাওয়া, হুমকি" onPress={() => router.push('/report')} /></Card><Btn kind="secondary" title="আমাদের লিখুন" onPress={() => router.push('/appeal?what=other')} /></Screen>;
}
