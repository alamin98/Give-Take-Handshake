import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Icon } from '@/components/Icon';
import { Btn, Card, Check, H, Note, P, Row, Screen, Skeleton, Stepper, T, Tag } from '@/components/ui';
import { services } from '@/services';
import { toast } from '@/state/toast';
import { useAction } from '@/state/useQuery';
import { color } from '@/theme/tokens';

/** R7 + R7.1. The demo never opens the camera here, so nobody shares a real ID with it by mistake. */
export default function IdCheck() {
  const { post } = useLocalSearchParams<{ post?: string }>(), demo = !!services.demo;
  const [kind, setKind] = useState<'student' | 'nid'>('student'), [ok, setOk] = useState(false), [shot, setShot] = useState<string>();
  const { busy, act } = useAction();
  const take = async (from: 'camera' | 'gallery') => {
    if (demo) return setShot('demo:id');
    try {
      if (from === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return toast('ক্যামেরার অনুমতি দিন, বা গ্যালারি থেকে নিন');
      const r = from === 'camera' ? await ImagePicker.launchCameraAsync({ quality: 0.9 }) : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });
      if (!r.canceled) setShot(r.assets[0].uri);
    } catch { toast('ছবি নেওয়া গেল না'); }
  };
  if (shot) return (
    <Screen title="ছবিটা দেখে নিন" onBack={() => setShot(undefined)} cta={<><Btn busy={busy} title="জমা দিন" onPress={() => act(() => services.auth.submitId(kind, shot), () => router.replace(`/id-status${post ? `?post=${post}` : ''}`))} /><Btn kind="secondary" title="আবার তুলুন" onPress={() => setShot(undefined)} /></>}>
      {demo ? <Card style={{ borderColor: color.borderStrong }}><T v="caption" c={color.text2}>ডেমো কার্ড, আসল নয়</T><View style={{ flexDirection: 'row', gap: 14 }}><View style={s.face}><Icon name="user" size={36} c={color.text2} /></View><View style={{ flex: 1, gap: 12, paddingTop: 6 }}><Skeleton h={12} /><Skeleton h={12} w="80%" /><Skeleton h={12} w="60%" /></View></View></Card>
        : <Image source={{ uri: shot }} accessibilityLabel="আপনার তোলা কার্ডের ছবি" resizeMode="contain" style={s.shot} />}
      <Card><T v="bodyStrong">পাঠানোর আগে মিলিয়ে নিন</T><Row icon="check" tone="ok" title="পুরো কার্ড দেখা যাচ্ছে" /><Row icon="check" tone="ok" title="নাম আর নম্বর পরিষ্কার পড়া যাচ্ছে" /><Row icon="check" tone="ok" title="আলো ঠিক আছে" /></Card>
      <Note>আমাদের একজন মিলিয়ে দেখেন, ১-২ দিন লাগতে পারে। যাচাই শেষে ছবি মুছে ফেলা হয়।</Note>
    </Screen>);
  return (
    <Screen title="পরিচয় যাচাই" cta={<><Btn disabled={!ok} title="ছবি তুলুন" onPress={() => take('camera')} />{!demo && <Btn kind="ghost" title="গ্যালারি থেকে দিন" onPress={() => (ok ? take('gallery') : toast('আগে নিচের অনুমতিতে টিক দিন'))} />}</>}>
      <Stepper at={3} of={3} text="ধাপ ৩/৩ · শেষ ধাপ" />
      <H>একবার আইডি যাচাই করুন</H><P>কেউ যেন জিনিস নিয়ে বিক্রি করতে না পারে, তাই সব গ্রহীতার আইডি একবার দেখা হয়।</P>
      <T v="bodyStrong">কোন আইডি দেবেন?</T>
      <View style={{ flexDirection: 'row', gap: 10 }}>{([['student', 'স্টুডেন্ট আইডি', 'কলেজ বা বিশ্ববিদ্যালয়'], ['nid', 'জাতীয় পরিচয়পত্র', 'NID কার্ড']] as const).map(([k, a, b]) => <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: kind === k }} aria-checked={kind === k} onPress={() => setKind(k)} style={[s.opt, kind === k && s.optOn]}><T v="bodyStrong">{a}</T><T v="caption" c={color.text2}>{b}</T></Pressable>)}</View>
      <View style={s.cam}><View style={s.camDot}><Icon name="camera" c={color.textBrand} /></View><T v="small">কার্ডের সামনের দিকের ছবি</T></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}><Tag icon="check" text="পুরো কার্ড ফ্রেমে" /><Tag icon="check" text="আলোতে তুলুন" /><Tag icon="check" text="ঝাপসা যেন না হয়" /></View>
      <Check on={ok} onChange={setOk}>আইডির ছবি শুধু যাচাইয়ের জন্য ব্যবহারে রাজি। একই আইডি দুইবার ঠেকাতে একটি গোপন কোড রাখা হবে।</Check>
      {demo && <Note tone="warn">ডেমোতে আসল আইডি লাগবে না, ক্যামেরাও খুলবে না।</Note>}
    </Screen>
  );
}
const s = StyleSheet.create({ shot: { width: '100%', height: 240, borderRadius: 16, backgroundColor: color.subtle }, face: { width: 76, height: 92, borderRadius: 10, backgroundColor: color.subtle, alignItems: 'center', justifyContent: 'center' }, opt: { flex: 1, borderWidth: 1.5, borderColor: color.borderStrong, borderRadius: 14, padding: 12, backgroundColor: color.surface }, optOn: { borderColor: color.brandStrong, backgroundColor: color.brandSubtle }, cam: { borderWidth: 2, borderStyle: 'dashed', borderColor: color.borderStrong, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 24, backgroundColor: color.surface }, camDot: { width: 52, height: 52, borderRadius: 26, backgroundColor: color.brandSubtle, alignItems: 'center', justifyContent: 'center' } });
