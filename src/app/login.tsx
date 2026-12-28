import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Btn, Card, Check, goBack, H, Note, Photo, Row, Screen, Sheet, Skeleton, Stepper, T } from '@/components/ui';
import { services, User } from '@/services';
import { setMode } from '@/state/draft';
import { useAction, useQuery } from '@/state/useQuery';
import { color } from '@/theme/tokens';

/** Where to go once the user is signed in, so nobody has to start over. */
export function afterLogin(u: User, intent: string, post?: string) {
  if (!u.phone) return `/phone?intent=${intent}${post ? `&post=${post}` : ''}`;
  if (intent === 'give') return '/post/new';
  if (!post) return '/home';
  return u.idStatus === 'approved' ? `/request/${post}` : `/id?post=${post}`;
}
export default function Login() {
  const { intent = 'want', post } = useLocalSearchParams<{ intent?: string; post?: string }>();
  const [ok, setOk] = useState(false), [pick, setPick] = useState(false), { busy, act } = useAction();
  const item = useQuery(async () => (post ? services.posts.get(post) : null), [post]);
  const accounts = useQuery(async () => (services.auth.accounts ? services.auth.accounts() : []));
  const give = intent === 'give';
  const enter = (demoId?: string) => act(async () => { const u = await services.auth.signInWithGoogle(demoId); setPick(false); setMode(give ? 'give' : 'want'); const to = afterLogin(u, intent, post); if (to === '/home') router.dismissTo('/home'); else router.replace(to); });
  return (
    <Screen title="লগইন" cta={<View style={{ flexDirection: 'row', gap: 8 }}><Btn kind="ghost" title="এখন না" onPress={goBack} style={{ flex: 2 }} /><Btn disabled={!ok} busy={busy && !pick} title="Google দিয়ে চালিয়ে যান" onPress={() => (services.auth.accounts ? setPick(true) : enter())} style={{ flex: 4, paddingHorizontal: 8 }} /></View>}>
      {item.data && <Card style={{ flexDirection: 'row', alignItems: 'center' }}><Photo src={item.data.photos[0]} style={{ width: 56, height: 56, borderRadius: 10 }} /><View style={{ flex: 1 }}><T v="bodyStrong">{item.data.title}</T><T v="small" c={color.text2}>{item.data.area} · {item.data.donorName} দিচ্ছেন</T></View></Card>}
      <Stepper at={1} of={give ? 2 : 3} text={give ? 'ধাপ ১/২ · এরপর ফোন' : 'ধাপ ১/৩ · এরপর ফোন, তারপর আইডি'} />
      <H>{give ? 'জিনিস দিতে লগইন করুন' : post ? 'জিনিসটি চাইতে লগইন করুন' : 'একবার লগইন করুন'}</H>
      <Card style={{ gap: 18 }}><Row icon="shield" title={give ? 'সঠিক ঠিকানা কেউ দেখবে না' : 'দাতা বাছাই না করা পর্যন্ত নাম-ফোন গোপন'} /><Row icon="heart" title="কোনো টাকা লাগবে না" /><Row icon="clock" title={give ? 'আইডি লাগবে না, প্রায় ১ মিনিট' : 'শুধু প্রথমবার, প্রায় ২ মিনিট'} /></Card>
      <Check on={ok} onChange={setOk}>আমার বয়স ১৮ বা বেশি। আমি নিয়ম ও গোপনীয়তা নীতি মানি।</Check>
      <Btn small kind="ghost" title="নিয়ম ও গোপনীয়তা পড়ুন" onPress={() => router.push('/rules')} />
      <Sheet open={pick} onClose={() => setPick(false)} title="অ্যাকাউন্ট বেছে নিন"><Note>এটি ডেমো। আসল Google লগইন পরে যুক্ত হবে।</Note>{busy ? <><Skeleton h={48} /><Skeleton h={48} /></> : accounts.data?.map((u) => <Row key={u.id} icon="user" title={u.name} sub={u.id === 'u-sabina' ? 'গ্রহীতা, সব যাচাই করা' : u.id === 'u-rahim' ? 'দাতা, ৪টি জিনিস দিয়েছেন' : 'নতুন, ফোন আর আইডি বাকি'} onPress={() => enter(u.id)} />)}</Sheet>
    </Screen>
  );
}
