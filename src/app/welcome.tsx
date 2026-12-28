import { View } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LogoMark } from '@/components/Icon';
import { Btn, Photo, Row, Screen, T } from '@/components/ui';
import { setMode } from '@/state/draft';
import { soon } from '@/state/toast';

export default function Welcome() {
  const go = async (m: 'want' | 'give') => { await AsyncStorage.setItem('handshake-seen', '1').catch(() => {}); setMode(m); router.replace('/home'); };
  return (
    <Screen header={<View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 }}><View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><LogoMark /><T v="bodyStrong">Handshake</T></View><Btn small kind="ghost" title="English" onPress={soon} /></View>}
      cta={<><Btn title="জিনিস দেখি" onPress={() => go('want')} /><Btn kind="ghost" title="আমার কিছু দেওয়ার আছে" onPress={() => go('give')} /></>}>
      <View style={{ flexDirection: 'row', gap: 8, height: 260 }}><Photo src="demo:laptop1" style={{ flex: 4, borderRadius: 20 }} /><View style={{ flex: 3, gap: 8 }}><Photo src="demo:books" style={{ flex: 1, borderRadius: 20 }} /><Photo src="demo:table1" style={{ flex: 1, borderRadius: 20 }} /></View></View>
      <T v="h2" role="header">দরকার নেই এমন জিনিস, দরকারি মানুষের হাতে</T>
      <Row icon="heart" title="পুরোটাই বিনামূল্যে" sub="কেউ টাকা চাইবে না, দেবেনও না" />
      <Row icon="shield" title="আপনার পরিচয় গোপন" sub="দাতা বাছাই করার আগে নাম-ফোন কেউ দেখে না" />
    </Screen>
  );
}
