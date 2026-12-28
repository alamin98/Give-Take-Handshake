import { ReactNode, useRef } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { startPost } from '@/components/Giving';
import { Icon } from '@/components/Icon';
import { ModeSwitch } from '@/components/ModeSwitch';
import { Avatar, Btn, Card, Circle, H, Link, P, Row, Screen, Skeleton, T } from '@/components/ui';
import { bn, phoneBn } from '@/lib/bn';
import { services } from '@/services';
import { useFilter, useMode } from '@/state/draft';
import { soon } from '@/state/toast';
import { useAction, useMe, useQuery } from '@/state/useQuery';
import { color } from '@/theme/tokens';

const ID = { none: 'আইডি যাচাই হয়নি', pending: 'যাচাই চলছে', approved: 'যাচাই করা', unreadable: 'ছবি পড়া যায়নি, আবার দিন', rejected: 'মেলানো যায়নি' };
/** Five quick taps on the page title open the demo menu. */
function useSecretTap() { const n = useRef({ c: 0, t: 0 }); return () => { const t = Date.now(); n.current = { c: t - n.current.t < 600 ? n.current.c + 1 : 1, t }; if (n.current.c >= 5 && services.demo) { n.current.c = 0; router.push('/demo'); } }; }
const Group = ({ title, children }: { title: string; children: ReactNode }) => <View style={{ gap: 8 }}><T v="caption" c={color.text2}>{title}</T><Card style={{ gap: 4, paddingVertical: 8 }}>{children}</Card></View>;

/** V3.3 "প্রোফাইল — দান এখানে". */
export default function Profile() {
  const mode = useMode(), { data: me } = useMe(), f = useFilter(), l = useQuery(async () => (me ? services.requests.limits() : null), [me?.id]), { busy, act } = useAction(), secret = useSecretTap();
  const head = <View style={{ paddingHorizontal: 16, paddingVertical: 10 }}><Pressable accessibilityLabel="প্রোফাইল শিরোনাম" onPress={secret} style={{ alignSelf: 'flex-start' }}><T v="h2" role="header">প্রোফাইল</T></Pressable></View>;
  const common = <><Row plain icon="shield" title="নিয়ম ও গোপনীয়তা" onPress={() => router.push('/rules')} /><Row plain icon="info" title="সাহায্য বা অভিযোগ" onPress={() => router.push('/help')} /><Row plain icon="mail" title="English" onPress={soon} /></>;
  if (me === undefined) return <Screen header={head}><Skeleton h={90} r={16} /><Skeleton h={60} r={16} /><Skeleton h={220} r={16} /></Screen>;
  if (me === null) return <Screen header={head}><View style={{ alignItems: 'center', gap: 12, paddingVertical: 16 }}><Circle icon="user" tone="brand" /><H center>আপনি লগইন করেননি</H><P center>জিনিস নিতে বা দিতে একবার লগইন করুন।</P></View><Btn title="লগইন করুন" onPress={() => router.push(`/login?intent=${mode}`)} /><ModeSwitch /><Group title="অ্যাপ">{common}</Group></Screen>;
  return (
    <Screen header={head} gap={18}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Avatar name={me.name} size={54} /><View style={{ flex: 1 }}><T v="h3" lines={1}>{me.name}</T><T v="caption" c={color.text2}>{ID[me.idStatus]}{l.data ? ` · এ মাসে পেয়েছেন ${bn(l.data.month)}/${bn(l.data.monthMax)}` : ''}</T></View>{me.idStatus === 'approved' && <Icon name="shield" c={color.textSuccess} />}</Card>
      <ModeSwitch />
      {me.admin && <Group title="টিম"><Row plain icon="shield" title="রিভিউ করুন" sub="আইডি, পোস্ট, রিপোর্ট" onPress={() => router.push('/admin')} /></Group>}
      <Group title="দান"><Row plain icon="gift" title="জিনিস দান করুন" sub="ছবি তুলে পোস্ট করুন" onPress={() => startPost(me)} /><Row plain icon="box" title="আমার দান" sub={me.given ? `${bn(me.given)}টি দিয়েছেন · পোস্ট ও অনুরোধ দেখুন` : 'পোস্ট ও অনুরোধ দেখুন'} onPress={() => router.push('/my-gives')} /></Group>
      <Group title="অ্যাকাউন্ট">
        <Row plain icon="clock" title="আমার সীমা" sub={l.data ? `অপেক্ষায় ${bn(l.data.pending)}/${bn(l.data.pendingMax)}` : '…'} onPress={() => router.push('/limits')} /><Row plain icon="pin" title="আমার এলাকা" sub={`${f.area}, ঢাকা`} onPress={() => router.push('/area')} />
        <Row plain icon="phone" title="ফোন নম্বর" sub={me.phone ? phoneBn(me.phone) : 'নম্বর দিন'} onPress={() => router.push('/edit-phone')} /><Row plain icon="check" title="আইডি যাচাই" sub={me.idStatus === 'approved' ? 'হয়ে গেছে, ছবি মুছে ফেলা হয়েছে' : ID[me.idStatus]} onPress={() => router.push('/id-status')} /><Row plain icon="x" title="ব্লক করা মানুষ" onPress={() => router.push('/blocked')} />{common}</Group>
      <Btn kind="secondary" busy={busy} title="লগআউট" onPress={() => act(() => services.auth.signOut(), () => router.navigate('/home'))} /><Link title="অ্যাকাউন্ট মুছে ফেলুন" onPress={() => router.push('/delete-account')} />
    </Screen>
  );
}
