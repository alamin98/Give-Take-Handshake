import { useState } from 'react';
import { router } from 'expo-router';
import { Btn, Card, Check, H, P, Row, Screen } from '@/components/ui';
import { services } from '@/services';
import { toast } from '@/state/toast';
import { useAction } from '@/state/useQuery';

export default function DeleteAccount() {
  const [ok, setOk] = useState(false), { busy, act } = useAction();
  return <Screen title="অ্যাকাউন্ট মুছুন" cta={<><Btn kind="danger" busy={busy} disabled={!ok} title="অ্যাকাউন্ট মুছে ফেলুন" onPress={() => act(() => services.auth.deleteAccount(), () => { toast('অ্যাকাউন্ট মুছে ফেলা হয়েছে'); router.dismissTo('/home'); })} /><Btn kind="ghost" title="থাক, রাখব" onPress={() => router.back()} /></>}><H>অ্যাকাউন্ট মুছে ফেলবেন?</H><P>এটা ফেরানো যাবে না।</P><Card><Row icon="user" tone="off" title="নাম আর ফোন নম্বর মুছে যাবে" /><Row icon="box" tone="off" title="চালু পোস্ট আর অনুরোধ বন্ধ হবে" /><Row icon="shield" tone="off" title="খোলা রিপোর্ট থাকলে সেটি শেষ হওয়া পর্যন্ত রাখা হবে" /></Card><Check on={ok} onChange={setOk}>আমি বুঝেছি, মুছে ফেলতে চাই</Check></Screen>;
}
