import { router, useLocalSearchParams } from 'expo-router';
import { Btn, Card, Num, Result, T } from '@/components/ui';
import { bn, whenBn } from '@/lib/bn';
import { services } from '@/services';
import { useQuery } from '@/state/useQuery';
import { color } from '@/theme/tokens';

export default function Sent() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useQuery(async () => { const r = await services.requests.get(id); return { post: await services.posts.get(r.postId), limits: await services.requests.limits() }; }, [id]);
  const now = services.now(), opens = data?.post.selectOpensAt ?? 0;
  return (
    <Result icon="check" tone="ok" title="অনুরোধ পাঠানো হয়েছে" text="দাতা আপনার নাম দেখবেন না, শুধু আপনার কারণ দেখবেন।" cta={<><Btn title="আমার অনুরোধ দেখুন" onPress={() => router.dismissTo('/requests')} /><Btn kind="ghost" title="আরও জিনিস দেখুন" onPress={() => router.dismissTo('/home')} /></>}>
      <Card><T v="bodyStrong">এরপর কী হবে</T><Num n="১">{data && opens > now ? `${whenBn(opens, now)} বাছাই খুলবে, তারপর দাতা একজনকে বেছে নেবেন` : 'দাতা এখন যেকোনো সময় একজনকে বেছে নেবেন'}</Num><Num n="২">আপনি বাছাই হলে নোটিফিকেশন আর দাতার ফোন নম্বর পাবেন</Num><Num n="৩">বাছাই না হলেও জানিয়ে দেব, সীমা থেকে কিছু কাটবে না</Num></Card>
      {data && <T v="small" center c={color.text2}>অপেক্ষায় আছে {bn(data.limits.pending)}/{bn(data.limits.pendingMax)} অনুরোধ</T>}
    </Result>
  );
}
