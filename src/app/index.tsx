import { useEffect } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LogoMark } from '@/components/Icon';
import { T } from '@/components/ui';
import { color, font } from '@/theme/tokens';

/** R0 splash. First visit goes to the welcome page, later visits straight home. */
export default function Splash() {
  useEffect(() => {
    const t = setTimeout(async () => { const seen = await AsyncStorage.getItem('handshake-seen').catch(() => null); router.replace(seen ? '/home' : '/welcome'); }, 900);
    return () => clearTimeout(t);
  }, []);
  return <View style={{ flex: 1, backgroundColor: color.brandStrong, alignItems: 'center', justifyContent: 'center', gap: 14 }}><LogoMark width={150} left="#e6f6f3" /><T v="h1" c={color.onBrand} style={{ fontFamily: font.enBold }}>Handshake</T></View>;
}
