import { router, useLocalSearchParams } from 'expo-router';
import { Btn, Card, Note, Result, Row } from '@/components/ui';
import { services } from '@/services';
import { toast } from '@/state/toast';
import { useAction } from '@/state/useQuery';

export default function Block() {
  const { user, name = 'এই ব্যক্তি' } = useLocalSearchParams<{ user: string; name?: string }>(), { busy, act } = useAction();
  return <Result icon="x" tone="bad" title={`${name}কে ব্লক করবেন?`} cta={<><Btn kind="danger" busy={busy} title="হ্যাঁ, ব্লক করুন" onPress={() => act(() => services.safety.block(user), () => { toast(`${name}কে ব্লক করা হয়েছে`); router.dismissTo('/home'); })} /><Btn kind="ghost" title="ফিরে যান" onPress={() => router.back()} /></>}><Card><Row icon="x" tone="off" title="একে অপরের পোস্ট দেখবেন না" /><Row icon="user" tone="off" title="তাকে জানানো হবে না" /><Row icon="check" tone="off" title="প্রোফাইল থেকে যেকোনো সময় ফেরানো যাবে" /></Card><Note>সমস্যা গুরুতর হলে রিপোর্টও করুন, আমরা দেখব।</Note></Result>;
}
