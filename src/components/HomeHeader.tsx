import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bn } from '@/lib/bn';
import { services, User } from '@/services';
import { useFilter } from '@/state/draft';
import { useQuery } from '@/state/useQuery';
import { color, shadowLg } from '@/theme/tokens';
import { startPost } from './Giving';
import { Icon, IconName } from './Icon';
import { useSwitch } from './ModeSwitch';
import { Avatar, Btn, Row, T } from './ui';

/** V3.3 header: the area on the left, the account menu on the right. */
export function HomeHeader({ me }: { me?: User | null }) {
  const f = useFilter(), i = useSafeAreaInsets(), { mode, ask, dialog } = useSwitch(); const [open, setOpen] = useState(false);
  const l = useQuery(async () => (me ? services.requests.limits() : null), [me?.id]);
  const go = (fn: () => void) => () => { setOpen(false); setTimeout(fn, 60); };
  const item = (icon: IconName, title: string, fn: () => void, sub?: string) => <Row plain icon={icon} title={title} sub={sub} right={null} onPress={go(fn)} />;
  return (
    <View style={s.head}>
      <Pressable accessibilityRole="button" accessibilityLabel={`এলাকা ${f.area}, মানচিত্রে বদলান`} onPress={() => router.push('/area')} style={{ flex: 1, alignItems: 'flex-start' }}>
        <T v="caption" c={color.text2}>আপনার এলাকা</T><View style={s.area}><Icon name="pin" size={20} c={color.textBrand} /><T v="h3" lines={1} style={{ flexShrink: 1 }}>{f.area}, ঢাকা</T><Icon name="chevDown" size={18} /></View></Pressable>
      {me ? <Pressable accessibilityRole="button" accessibilityLabel="অ্যাকাউন্ট মেনু" accessibilityState={{ expanded: open }} onPress={() => setOpen(true)} style={s.account}><Avatar name={me.name} size={46} /><Icon name="chevDown" size={18} /></Pressable> : me === null ? <Btn small title="লগইন" onPress={() => router.push(`/login?intent=${mode}`)} style={{ borderRadius: 999, paddingHorizontal: 20 }} /> : null}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent navigationBarTranslucent>
        <View style={s.frame}><Pressable accessibilityLabel="মেনু বন্ধ করুন" style={s.scrim} onPress={() => setOpen(false)} />
          <View accessibilityViewIsModal style={[s.menu, { top: i.top + 62 }]}>
            <T v="h3" lines={1}>{me?.name}</T><T v="caption" c={color.text2}>{mode === 'give' ? `দাতা · ${bn(me?.given ?? 0)}টি জিনিস দিয়েছেন` : `${me?.idStatus === 'approved' ? 'যাচাই করা' : 'আইডি যাচাই বাকি'}${l.data ? ` · এ মাসে ${bn(l.data.month)}/${bn(l.data.monthMax)}` : ''}`}</T>
            <View style={{ height: 4 }} />
            {item('user', 'প্রোফাইল', () => router.navigate('/profile'))}
            {mode === 'want' ? item('inbox', 'আমার অনুরোধ', () => router.navigate('/requests')) : item('inbox', 'আসা অনুরোধ', () => router.navigate('/requests'))}
            {item('gift', 'জিনিস দান করুন', () => startPost(me), 'অব্যবহৃত কিছু থাকলে')}
            {item('swap', mode === 'want' ? 'দাতা হিসেবে যান' : 'গ্রহীতা হিসেবে যান', () => ask(mode === 'want' ? 'give' : 'want'))}
            {item('info', 'সাহায্য', () => router.push('/help'))}
          </View></View>
      </Modal>{dialog}
    </View>
  );
}
const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8, minHeight: 66 }, area: { flexDirection: 'row', gap: 5, alignItems: 'center' }, account: { flexDirection: 'row', gap: 4, alignItems: 'center', minHeight: 48 },
  frame: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center' }, scrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(18,23,23,0.4)' }, menu: { position: 'absolute', right: 16, width: 272, backgroundColor: color.surface, borderRadius: 20, padding: 18, gap: 2, ...shadowLg },
});
