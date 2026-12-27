import { View } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LogoMark } from '@/components/Icon';
import { Btn, H, Photo, Row, Screen, T } from '@/components/ui';
import { font } from '@/theme/tokens';
import { setMode } from '@/state/draft';
import { soon } from '@/state/toast';

export default function Welcome() {
  const go = async (m: 'want' | 'give') => { await AsyncStorage.setItem('handshake-seen', '1').catch(() => {}); setMode(m); router.replace('/home'); };
  return (
    <Screen header={<View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 }}><View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><LogoMark /><T v="bodyStrong" style={{ fontFamily: font.en }}>Handshake</T></View><Btn small kind="ghost" title="English" onPress={soon} /></View>}
      cta={<><Btn title="জিনিস দেখি" onPress={() => go('want')} /><Btn kind="ghost" title="আমার কিছু দেওয়ার আছে" onPress={() => go('give')} /></>}>
      <View style={{ flexDirection: 'row', gap: 8, height: 260 }}><Photo src="demo:laptop1" style={{ flex: 4, borderRadius: 16 }} /><View style={{ flex: 3, gap: 8 }}><Photo src="demo:books" style={{ flex: 1, borderRadius: 16 }} /><Photo src="demo:table1" style={{ flex: 1, borderRadius: 16 }} /></View></View>
      <H>আপনার অদরকারি জিনিস, যার দরকার তার হাতে</H>
      <Row icon="heart" title="পুরোটাই বিনামূল্যে" sub="কেউ টাকা চাইবে না, দেবেনও না" />
      <Row icon="shield" title="আপনার পরিচয় গোপন" sub="দাতা বাছাই করার আগে নাম-ফোন কেউ দেখে না" />
    </Screen>
  );
}
