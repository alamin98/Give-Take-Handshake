import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Icon } from '@/components/Icon';
import { Btn, Card, Circle, H, Link, P, Row, Screen, Sheet, Skeleton, T } from '@/components/ui';
import { AREAS } from '@/lib/labels';
import { bn, phoneBn } from '@/lib/bn';
import { services } from '@/services';
import { setFilter } from '@/state/draft';
import { soon } from '@/state/toast';
import { useAction, useMe, useQuery } from '@/state/useQuery';
import { color } from '@/theme/tokens';

const ID = { none: 'এখনো করা হয়নি', pending: 'যাচাই চলছে', approved: 'যাচাই করা হয়েছে, ছবি মুছে ফেলা হয়েছে', unreadable: 'ছবি পড়া যায়নি, আবার দিন', rejected: 'মেলানো যায়নি' };
export default function Profile() {
  const { data: me } = useMe(), l = useQuery(async () => (me ? services.requests.limits() : null), [me?.id]), { busy, act } = useAction(); const [area, setArea] = useState(false);
  const head = <View style={{ paddingHorizontal: 16, paddingVertical: 10 }}><T v="h2" role="header">প্রোফাইল</T></View>;
  const common = <Card style={{ gap: 4 }}><Row icon="info" title="নিয়ম ও গোপনীয়তা" onPress={() => router.push('/rules')} /><Row icon="flag" title="সাহায্য বা অভিযোগ" onPress={() => router.push('/help')} /><Row icon="more" title="English" onPress={soon} /></Card>;
  if (me === undefined) return <Screen header={head}><Skeleton h={190} r={16} /><Skeleton h={220} r={16} /></Screen>;
  if (me === null) return <Screen header={head}><View style={{ alignItems: 'center', gap: 12, paddingVertical: 16 }}><Circle icon="user" tone="brand" /><H center>আপনি লগইন করেননি</H><P center>জিনিস নিতে বা দিতে একবার লগইন করুন।</P></View><Btn title="লগইন করুন" onPress={() => router.push('/login?intent=want')} />{common}</Screen>;
  return (
    <Screen header={head}>
      <Card style={{ gap: 4 }}><Row icon="user" title={me.name} sub="Google অ্যাকাউন্ট দিয়ে লগইন" /><Row icon="shield" tone={me.idStatus === 'approved' ? 'ok' : me.idStatus === 'rejected' ? 'bad' : 'warn'} title="আইডি যাচাই" sub={ID[me.idStatus]} onPress={() => router.push('/id-status')} /><Row icon="phone" title={me.phone ? phoneBn(me.phone) : 'ফোন নম্বর নেই'} sub={me.phone ? 'নম্বর বদলান' : 'নম্বর দিন'} onPress={() => router.push('/edit-phone')} /></Card>
      <Card style={{ gap: 4 }}><Row icon="gift" title="আমার সীমা" sub={l.data ? `এ মাসে ${bn(l.data.month)}/${bn(l.data.monthMax)} · অপেক্ষায় ${bn(l.data.pending)}/${bn(l.data.pendingMax)}` : '…'} onPress={() => router.push('/limits')} /><Row icon="pin" title="আমার এলাকা" sub={`${me.area}, ঢাকা`} onPress={() => setArea(true)} /><Row icon="x" title="ব্লক করা মানুষ" onPress={() => router.push('/blocked')} /></Card>
      {common}
      <Btn kind="secondary" busy={busy} title="লগআউট" onPress={() => act(() => services.auth.signOut(), () => router.navigate('/home'))} /><Link title="অ্যাকাউন্ট মুছে ফেলুন" onPress={() => router.push('/delete-account')} />
      <Sheet open={area} onClose={() => setArea(false)} title="আমার এলাকা">{AREAS.map((a) => <Row key={a} icon="pin" title={`${a}, ঢাকা`} right={a === me.area ? <Icon name="check" c={color.textBrand} /> : undefined} onPress={() => act(() => services.auth.saveArea(a), () => { setFilter({ area: a }); setArea(false); })} />)}</Sheet>
    </Screen>
  );
}
