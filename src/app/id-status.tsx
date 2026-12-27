import { router, useLocalSearchParams } from 'expo-router';
import { Btn, Card, Loading, Result, Row, T } from '@/components/ui';
import { useMe } from '@/state/useQuery';

export default function IdStatus() {
  const { post } = useLocalSearchParams<{ post?: string }>(); const { data: me } = useMe();
  if (!me) return <Loading />;
  const home = () => router.dismissTo('/home'), again = () => router.replace(`/id${post ? `?post=${post}` : ''}`);
  if (me.idStatus === 'approved') return <Result icon="check" tone="ok" title="যাচাই হয়ে গেছে!" text="এখন অনুরোধ পাঠাতে পারবেন। আপনার আইডির ছবি মুছে ফেলা হয়েছে, শুধু “যাচাই করা” চিহ্ন থাকবে।" cta={<><Btn title={post ? 'অনুরোধ লিখুন' : 'জিনিস দেখুন'} onPress={() => (post ? router.replace(`/request/${post}`) : home())} />{post && <Btn kind="ghost" title="পরে করব" onPress={home} />}</>} />;
  if (me.idStatus === 'unreadable') return <Result icon="info" tone="bad" title="ছবিটা পড়া যায়নি" text="চিন্তা নেই, আবার চেষ্টা করতে পারবেন।" cta={<><Btn title="আবার ছবি তুলুন" onPress={again} /><Btn kind="ghost" title="সাহায্য দরকার" onPress={() => router.push('/help')} /></>}><Card><T v="bodyStrong">কেন হতে পারে</T><Row icon="x" tone="bad" title="ছবি ঝাপসা ছিল" /><Row icon="x" tone="bad" title="কার্ডের কোনা কেটে গেছে" /><Row icon="x" tone="bad" title="আলো খুব কম বা বেশি ছিল" /></Card></Result>;
  if (me.idStatus === 'rejected') return <Result icon="info" tone="bad" title="আইডি মেলানো গেল না" text="অনুরোধ পাঠাতে যাচাই লাগবে। জিনিস দেখা, শেয়ার করা আর দেওয়া আগের মতোই চলবে।" cta={<><Btn title="অন্য আইডি দিন" onPress={again} /><Btn kind="ghost" title="ভুল মনে হলে জানান" onPress={() => router.push('/appeal?what=id')} /></>}><Card><Row icon="user" tone="bad" title="কারণ: নাম মেলেনি" sub="আইডির নাম আর অ্যাকাউন্টের নাম আলাদা।" /><Row icon="check" tone="ok" title="আইডির ছবি মুছে ফেলা হয়েছে" /></Card></Result>;
  if (me.idStatus === 'none') return <Result icon="shield" tone="brand" title="আইডি যাচাই বাকি" text="অনুরোধ পাঠানোর আগে একবার আইডি দেখাতে হবে।" cta={<><Btn title="যাচাই শুরু করুন" onPress={again} /><Btn kind="ghost" title="পরে করব" onPress={home} /></>} />;
  return <Result icon="clock" title="যাচাই চলছে" text="AI মিলিয়ে দেখছে, সাধারণত কয়েক সেকেন্ড। নিশ্চিত না হলে আমরা নিজেরা দেখি, তখন ১-২ দিন লাগতে পারে।" cta={<Btn title="জিনিস দেখতে থাকুন" onPress={home} />}><Card><Row icon="check" tone="ok" title="ছবি পেয়েছি" /><Row icon="clock" tone="info" title="আইডি মিলিয়ে দেখা হচ্ছে" /><Row icon="inbox" tone="off" title="তারপর অনুরোধ পাঠাতে পারবেন" /></Card></Result>;
}
