import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color } from '@/theme/tokens';
import { services } from '@/services';
import { useQuery } from '@/state/useQuery';
import { Icon, IconName } from './Icon';
import { T } from './ui';

const TABS: { id: string; label: string; icon: IconName }[] = [{ id: 'home', label: 'হোম', icon: 'home' }, { id: 'requests', label: 'অনুরোধ', icon: 'inbox' }, { id: 'notifications', label: 'নোটিফিকেশন', icon: 'bell' }, { id: 'profile', label: 'প্রোফাইল', icon: 'user' }];
export function BottomNav({ on }: { on: string }) {
  const i = useSafeAreaInsets();
  const { data: unread } = useQuery(() => services.notices.unread());
  return (
    <View accessibilityRole="tablist" style={[s.nav, { paddingBottom: Math.max(10, i.bottom) }]}>
      {TABS.map((t) => { const a = t.id === on, c = a ? color.textBrand : color.text2; return (
        <Pressable key={t.id} accessibilityRole="tab" accessibilityLabel={t.label} accessibilityState={{ selected: a }} onPress={() => router.navigate(`/${t.id}`)} style={s.tab}>
          <View style={[s.pill, a && { backgroundColor: color.brandSubtle }]}><Icon name={t.icon} c={c} />{t.id === 'notifications' && !!unread && <View style={s.dot} />}</View>
          <T v="caption" lines={1} c={c}>{t.label}</T>
        </Pressable>); })}
    </View>
  );
}
const s = StyleSheet.create({ nav: { flexDirection: 'row', backgroundColor: color.surface, borderTopWidth: 1, borderTopColor: color.border, paddingTop: 8 }, tab: { flex: 1, alignItems: 'center', gap: 2, minHeight: 52 }, pill: { width: 60, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }, dot: { position: 'absolute', top: 3, right: 15, width: 8, height: 8, borderRadius: 4, backgroundColor: color.danger } });
