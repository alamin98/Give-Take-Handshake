import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Mode, setMode, useMode } from '@/state/draft';
import { toast } from '@/state/toast';
import { color, shadowSm } from '@/theme/tokens';
import { Icon } from './Icon';
import { Btn, Dialog, T } from './ui';

const NAME = { want: 'গ্রহীতা', give: 'দাতা' } as const;
/** Changing between donor and receiver always asks first. */
export function useSwitch() {
  const mode = useMode(), [to, setTo] = useState<Mode | null>(null), next = to ?? (mode === 'want' ? 'give' : 'want');
  const dialog = (
    <Dialog open={!!to} onClose={() => setTo(null)} icon={next === 'give' ? 'gift' : 'box'} title={`${NAME[next]} হিসেবে যাবেন?`} text={`আপনি ${NAME[mode]} থেকে ${NAME[next]} হচ্ছেন। ${next === 'give' ? 'হোমে আপনার দান আর আসা অনুরোধ দেখাবে।' : 'হোমে কাছের জিনিসগুলো দেখাবে।'}`} foot="আগের কিছুই মুছবে না, যেকোনো সময় ফিরতে পারবেন">
      <Btn title={`হ্যাঁ, ${NAME[next]} হিসেবে যাব`} onPress={() => { setTo(null); setMode(next); toast(`এখন আপনি ${NAME[next]} হিসেবে আছেন`); router.navigate('/home'); }} /><Btn kind="ghost" title="এখন না" onPress={() => setTo(null)} />
    </Dialog>);
  return { mode, ask: (m: Mode) => m !== mode && setTo(m), dialog };
}
export function ModeSwitch() {
  const { mode, ask, dialog } = useSwitch();
  return (
    <View style={{ gap: 8 }}><T v="caption" c={color.text2}>এখন আছেন</T>
      <View accessibilityRole="tablist" style={s.toggle}>{(['want', 'give'] as const).map((k) => { const on = mode === k, c = on ? color.textBrand : color.text2; return <Pressable key={k} accessibilityRole="tab" accessibilityLabel={`${NAME[k]} হিসেবে`} accessibilityState={{ selected: on }} onPress={() => ask(k)} style={[s.seg, on && s.on]}><Icon name={k === 'want' ? 'box' : 'gift'} size={20} c={c} /><T v="bodyStrong" c={c}>{NAME[k]}</T></Pressable>; })}</View>{dialog}
    </View>
  );
}
const s = StyleSheet.create({ toggle: { flexDirection: 'row', backgroundColor: color.subtle, borderRadius: 16, padding: 4 }, seg: { flex: 1, minHeight: 48, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 13 }, on: { backgroundColor: color.surface, ...shadowSm } });
