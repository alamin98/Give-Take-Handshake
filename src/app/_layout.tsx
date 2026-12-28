import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BalooDa2_400Regular } from '@expo-google-fonts/baloo-da-2/400Regular';
import { BalooDa2_500Medium } from '@expo-google-fonts/baloo-da-2/500Medium';
import { BalooDa2_600SemiBold } from '@expo-google-fonts/baloo-da-2/600SemiBold';
import { BalooDa2_700Bold } from '@expo-google-fonts/baloo-da-2/700Bold';
import { BricolageGrotesque_400Regular } from '@expo-google-fonts/bricolage-grotesque/400Regular';
import { BricolageGrotesque_500Medium } from '@expo-google-fonts/bricolage-grotesque/500Medium';
import { BricolageGrotesque_600SemiBold } from '@expo-google-fonts/bricolage-grotesque/600SemiBold';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { Toaster } from '@/components/ui';
import { loadPrefs } from '@/state/draft';
import { color } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Root() {
  const [ready, failed] = useFonts({ BalooDa2_400Regular, BalooDa2_500Medium, BalooDa2_600SemiBold, BalooDa2_700Bold, BricolageGrotesque_400Regular, BricolageGrotesque_500Medium, BricolageGrotesque_600SemiBold, BricolageGrotesque_700Bold });
  const [prefs, setPrefs] = useState(false), go = (ready || !!failed) && prefs;
  useEffect(() => { loadPrefs().finally(() => setPrefs(true)); }, []);
  useEffect(() => { if (go) SplashScreen.hideAsync().catch(() => {}); }, [go]);
  if (!go) return <View style={{ flex: 1, backgroundColor: color.brandStrong }} />;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={s.page}><View style={s.phone}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.page }, animation: 'slide_from_right' }} />
        <Toaster />
      </View></View>
    </SafeAreaProvider>
  );
}
/** On a computer the web version stays phone-width in the middle. */
const s = StyleSheet.create({ page: { flex: 1, backgroundColor: color.border, alignItems: 'center' }, phone: { flex: 1, width: '100%', maxWidth: 480, backgroundColor: color.page, overflow: 'hidden' } });
