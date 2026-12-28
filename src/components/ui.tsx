import React, { ReactNode, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, font, latinOf, MAX_FONT_SCALE, radius, shadow, shadowLg, shadowSm, type } from '@/theme/tokens';
import { ServiceError } from '@/services';
import { onToast } from '@/state/toast';
import { Icon, IconName } from './Icon';

type Variant = keyof typeof type;
const LATIN = /([A-Za-z][A-Za-z0-9+@._'’-]*(?:[ ,&/()-]+[A-Za-z0-9+@._'’-]+)*)/;
/** Bangla stays in Baloo Da 2; every English run inside it is set in Bricolage Grotesque automatically. */
function mixed(children: ReactNode, family: string, size: number): ReactNode {
  const list = React.Children.toArray(children);
  if (!list.every((x) => typeof x === 'string' || typeof x === 'number')) return children;
  const parts = list.join('').split(LATIN);
  if (parts.length === 1) return children;
  const style = { fontFamily: latinOf[family] ?? family, fontSize: size * 0.95 };
  return parts.map((x, i) => (i % 2 ? <Text key={i} style={style}>{x}</Text> : x));
}
export function T({ v = 'body', c = color.text, center, style, children, lines, role }: { v?: Variant; c?: string; center?: boolean; style?: StyleProp<TextStyle>; children: ReactNode; lines?: number; role?: 'header' }) {
  const size = StyleSheet.flatten(style)?.fontSize ?? type[v].fontSize;
  return <Text role={role === 'header' ? 'heading' : undefined} numberOfLines={lines} maxFontSizeMultiplier={MAX_FONT_SCALE} style={[type[v], { color: c }, center && { textAlign: 'center' }, style]}>{mixed(children, type[v].fontFamily, size)}</Text>;
}
/** A text box holds one font, so it follows what is typed. */
export const typed = (v?: string) => ({ fontFamily: v && /[A-Za-z]/.test(v) && !/[\u0980-\u09ff]/.test(v) ? font.en : font.bn });
export const H = ({ children, center }: { children: ReactNode; center?: boolean }) => <T v="h2" center={center} role="header">{children}</T>;
export const P = ({ children, center }: { children: ReactNode; center?: boolean }) => <T c={color.text2} center={center}>{children}</T>;
export const Label = ({ children, right }: { children: ReactNode; right?: ReactNode }) => <View style={s.label}><T v="small">{children}</T>{right}</View>;

const BTN = {
  primary: { bg: color.brandStrong, down: color.brandPressed, fg: color.onBrand, border: 'transparent' },
  secondary: { bg: color.surface, down: color.brandSubtle, fg: color.textBrand, border: color.borderBrand },
  ghost: { bg: 'transparent', down: color.subtle, fg: color.textBrand, border: 'transparent' },
  danger: { bg: color.danger, down: color.textDanger, fg: color.onBrand, border: 'transparent' },
};
export function Btn({ title, onPress, kind = 'primary', disabled, busy, style, small }: { title: string; onPress: () => void; kind?: keyof typeof BTN; disabled?: boolean; busy?: boolean; style?: StyleProp<ViewStyle>; small?: boolean }) {
  const k = BTN[kind], off = disabled || busy;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!off, busy: !!busy }} disabled={off} onPress={onPress}
      style={({ pressed }) => [s.btn, small && s.btnSmall, { backgroundColor: disabled && kind !== 'ghost' ? color.disabled : pressed ? k.down : k.bg, borderColor: disabled ? 'transparent' : k.border, transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}>
      {busy ? <ActivityIndicator color={k.fg} /> : <T v="button" center c={disabled ? color.text2 : k.fg}>{title}</T>}
    </Pressable>
  );
}
export function Link({ title, onPress, icon, c = color.text2 }: { title: string; onPress: () => void; icon?: IconName; c?: string }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={s.link}>{icon && <Icon name={icon} size={20} c={c} />}<T v="small" c={c}>{title}</T></Pressable>;
}

const TONE = {
  info: { bg: color.infoSubtle, fg: color.textInfo, icon: 'info' }, warn: { bg: color.warningSubtle, fg: color.textWarning, icon: 'shield' },
  ok: { bg: color.successSubtle, fg: color.textSuccess, icon: 'check' }, bad: { bg: color.dangerSubtle, fg: color.textDanger, icon: 'info' },
  brand: { bg: color.brandSubtle, fg: color.textBrand, icon: 'shield' }, off: { bg: color.subtle, fg: color.text2, icon: 'info' },
} as const;
export type Tone = keyof typeof TONE;
export function Note({ tone = 'info', children, icon }: { tone?: Tone; children: ReactNode; icon?: IconName }) {
  const t = TONE[tone];
  return <View style={[s.note, { backgroundColor: t.bg }]}><View style={{ marginTop: 2 }}><Icon name={icon ?? t.icon} size={20} c={t.fg} /></View><T v="small" style={s.flex}>{children}</T></View>;
}
export function AiNote({ title, children, footer }: { title?: string; children: ReactNode; footer?: ReactNode }) {
  return <View style={[s.note, { backgroundColor: color.infoSubtle, borderRadius: radius.lg }]}><View style={s.aiDot}><Icon name="sparkle" size={18} c={color.textInfo} /></View><View style={[s.flex, { gap: 4 }]}>{title && <T v="bodyStrong">{title}</T>}<T v="small">{children}</T>{footer}</View></View>;
}
export const AiBadge = ({ text }: { text: string }) => <View style={s.badge}><Icon name="sparkle" size={14} c={color.textInfo} /><T v="caption" c={color.textInfo}>{text}</T></View>;
export function Tag({ text, tone = 'off', icon }: { text: string; tone?: Tone | 'amber'; icon?: IconName }) {
  const t = tone === 'amber' ? { bg: color.accentSubtle, fg: color.text } : TONE[tone];
  return <View style={[s.tag, { backgroundColor: t.bg }]}>{icon && <Icon name={icon} size={14} c={tone === 'amber' ? color.textWarning : t.fg} />}<T v="caption" c={t.fg}>{text}</T></View>;
}
export function Circle({ icon, tone = 'info' }: { icon: IconName; tone?: Tone }) { const t = TONE[tone]; return <View style={[s.circle, { backgroundColor: t.bg }]}><Icon name={icon} size={40} c={tone === 'warn' ? color.text : t.fg} /></View>; }

export function Chip({ label, on, onPress, icon }: { label: string; on?: boolean; onPress: () => void; icon?: IconName }) {
  const c = on ? color.onBrand : color.text;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress} style={[s.chip, on && { backgroundColor: color.brandStrong, borderColor: color.brandStrong }]}>
      {(icon || on) && <Icon name={icon ?? 'check'} size={18} c={c} />}<T v="small" c={c}>{label}</T>
    </Pressable>
  );
}
export const Chips = ({ children }: { children: ReactNode }) => <View style={s.wrap}>{children}</View>;
export function Pick<V extends string>({ options, value, onChange }: { options: readonly (V | { id: V; label: string; icon?: IconName })[]; value?: V | V[]; onChange: (v: V) => void }) {
  return <Chips>{options.map((o) => { const x = typeof o === 'string' ? { id: o as V, label: o as string } : (o as { id: V; label: string; icon?: IconName }); return <Chip key={x.id} label={x.label} icon={x.icon} on={Array.isArray(value) ? value.includes(x.id) : value === x.id} onPress={() => onChange(x.id)} />; })}</Chips>;
}

export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.card, style]}>{children}</View>;
export function Row({ icon, title, sub, tone = 'brand', onPress, right, plain }: { icon: IconName; title: string; sub?: string; tone?: Tone; plain?: boolean; onPress?: () => void; right?: ReactNode }) {
  const t = TONE[tone];
  const body = <>{plain ? <Icon name={icon} size={22} c={t.fg} /> : <View style={[s.dot, { backgroundColor: t.bg }]}><Icon name={icon} size={18} c={tone === 'warn' ? color.text : t.fg} /></View>}<View style={s.flex}><T v="small">{title}</T>{!!sub && <T v="small" c={color.text2}>{sub}</T>}</View>{right === undefined ? onPress && <Icon name="chevRight" size={20} c={color.text2} /> : right}</>;
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={({ pressed }) => [s.row, s.rowTap, pressed && { opacity: 0.6 }]}>{body}</Pressable> : <View style={s.row}>{body}</View>;
}
export const Num = ({ n, children }: { n: string; children: ReactNode }) => <View style={s.row}><View style={s.num}><T v="small" c={color.textBrand}>{n}</T></View><T v="small" style={s.flex}>{children}</T></View>;
export function Check({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onChange(!on)} style={s.check}><View style={[s.box, on && { backgroundColor: color.brandStrong, borderColor: color.brandStrong }]}>{on && <Icon name="check" size={16} c={color.onBrand} sw={3} />}</View><T v="small" style={s.flex}>{children}</T></Pressable>;
}
export function Input({ multi, prefix, bad, style, ...p }: TextInputProps & { multi?: boolean; prefix?: string; bad?: boolean }) {
  const [f, setF] = useState(false);
  return (
    <View style={[s.input, multi && s.multi, { borderColor: bad ? color.danger : f ? color.borderBrand : color.borderStrong }, f && { borderWidth: 2, paddingHorizontal: 13 }]}>
      {prefix && <><T>{prefix}</T><View style={s.vline} /></>}
      <TextInput {...p} multiline={multi} onFocus={() => setF(true)} onBlur={() => setF(false)} placeholderTextColor={color.text3} accessibilityLabel={p.accessibilityLabel ?? p.placeholder}
        maxFontSizeMultiplier={MAX_FONT_SCALE} style={[type.body, typed(p.value), s.flex, s.field, multi && { minHeight: 84, textAlignVertical: 'top' }, style]} />
    </View>
  );
}
export const Stepper = ({ at, of, text }: { at: number; of: number; text: string }) => <View style={{ gap: 6 }}><View style={s.steps}>{Array.from({ length: of }, (_, i) => <View key={i} style={[s.step, i < at && { backgroundColor: color.brandStrong }]} />)}</View><T v="small" c={color.text2}>{text}</T></View>;
export const Bar = ({ value }: { value: number }) => <View style={s.track}><View style={[s.fill, { width: `${Math.round(Math.max(0.03, Math.min(1, value)) * 100)}%` }]} /></View>;

const PHOTOS: Record<string, number> = { laptop1: require('@assets/photos/laptop1.jpg'), laptop2: require('@assets/photos/laptop2.jpg'), table1: require('@assets/photos/table1.jpg'), table2: require('@assets/photos/table2.jpg'), books: require('@assets/photos/books.jpg'), clothes: require('@assets/photos/clothes.jpg') };
export const DEMO_PHOTOS = Object.keys(PHOTOS).map((k) => `demo:${k}`);
/** `full` loads the big file; everywhere else the small one saves data. */
export function Photo({ src: ref, style, label, full }: { src?: string; style: StyleProp<ViewStyle>; label?: string; full?: boolean }) {
  const src = !full && ref?.startsWith('http') && ref.includes('/posts/') ? ref.replace(/\.jpg$/, '_s.jpg') : ref;
  const source = src?.startsWith('demo:') ? PHOTOS[src.slice(5)] : src ? { uri: src } : undefined;
  return <View style={[{ overflow: 'hidden', backgroundColor: color.subtle }, style]}>{source && <Image accessibilityLabel={label ?? 'জিনিসের ছবি'} source={source} style={{ width: '100%', height: '100%' }} resizeMode="cover" />}</View>;
}
export const Avatar = ({ name, size = 40 }: { name: string; size?: number }) => <View style={[s.avatar, { width: size, height: size }]}><T v="bodyStrong" c={color.textBrand}>{name.charAt(0)}</T></View>;

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/home'));
export function TopBar({ title, right, onBack = goBack }: { title: string; right?: ReactNode; onBack?: () => void }) {
  return <View style={s.top}><Pressable accessibilityRole="button" accessibilityLabel="ফিরে যান" onPress={onBack} style={s.back}><Icon name="chevLeft" size={22} /></Pressable><T v="h3" lines={1} style={s.flex} role="header">{title}</T>{right}</View>;
}

/** Page frame: safe areas, scrolling content, buttons that stay at the bottom. */
export function Screen({ title, right, onBack, children, cta, center, nav, gap = 14, pad = 16, header, refreshKey }: { title?: string; right?: ReactNode; onBack?: () => void; children: ReactNode; cta?: ReactNode; center?: boolean; nav?: ReactNode; gap?: number; pad?: number; header?: ReactNode; refreshKey?: string }) {
  const i = useSafeAreaInsets();
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => { ref.current?.scrollTo({ y: 0, animated: false }); }, [refreshKey]);
  return (
    <View style={[s.screen, { paddingTop: i.top }]}>
      {title !== undefined && <TopBar title={title} right={right} onBack={onBack} />}{header}
      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={ref} style={s.flex} keyboardShouldPersistTaps="handled" contentContainerStyle={[{ gap, paddingHorizontal: center ? 24 : pad, paddingTop: 8, paddingBottom: 24 }, center && s.center]}>{children}</ScrollView>
        {cta && <View style={[s.cta, { paddingBottom: Math.max(16, i.bottom + 8) }]}>{cta}</View>}
      </KeyboardAvoidingView>
      {nav}
    </View>
  );
}
export function Result({ icon, tone, title, text, children, cta, bar }: { icon: IconName; tone?: Tone; title: string; text?: string; children?: ReactNode; cta?: ReactNode; bar?: string }) {
  return <Screen center title={bar} cta={cta}><Circle icon={icon} tone={tone} /><H center>{title}</H>{text && <P center>{text}</P>}{children && <View style={{ alignSelf: 'stretch', gap: 14 }}>{children}</View>}</Screen>;
}

export function Skeleton({ h = 20, w = '100%', r = 12 }: { h?: number; w?: number | `${number}%`; r?: number }) {
  const [a] = useState(() => new Animated.Value(0.5));
  useEffect(() => { const l = Animated.loop(Animated.sequence([Animated.timing(a, { toValue: 1, duration: 700, useNativeDriver: Platform.OS !== 'web' }), Animated.timing(a, { toValue: 0.5, duration: 700, useNativeDriver: Platform.OS !== 'web' })])); l.start(); return () => l.stop(); }, [a]);
  return <Animated.View style={{ height: h, width: w, borderRadius: r, backgroundColor: color.border, opacity: a }} />;
}
export const Loading = ({ title }: { title?: string }) => <Screen title={title}><View accessibilityLabel="লোড হচ্ছে" style={{ gap: 14 }}><Skeleton h={220} r={16} /><Skeleton w="70%" /><Skeleton w="40%" /><Skeleton h={110} r={16} /><Skeleton /><Skeleton w="80%" /></View></Screen>;
export function Problem({ error, retry, title }: { error?: ServiceError; retry: () => void; title?: string }) {
  const off = error?.code === 'offline';
  return <Result bar={title} icon="info" tone="off" title={off ? 'ইন্টারনেট নেই' : 'এটি পাওয়া গেল না'} text={off ? 'নেট এলে আবার চেষ্টা করুন। আপনার লেখা মুছে যায়নি।' : 'জিনিসটি হয়তো সরিয়ে ফেলা হয়েছে।'} cta={<><Btn title="আবার চেষ্টা করুন" onPress={retry} /><Btn kind="ghost" title="হোমে ফিরে যান" onPress={() => router.navigate('/home')} /></>} />;
}
export function ProblemCard({ error, retry }: { error?: ServiceError; retry: () => void }) {
  return <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 24 }}><Icon name="info" size={32} c={color.text2} /><T v="bodyStrong">{error?.code === 'offline' ? 'ইন্টারনেট নেই' : 'আনা গেল না'}</T><Btn small kind="secondary" title="আবার চেষ্টা করুন" onPress={retry} /></Card>;
}

export function Sheet({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: string }) {
  const i = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={s.frame}><Pressable accessibilityLabel="বন্ধ করুন" style={s.scrim} onPress={onClose} />
        <View accessibilityViewIsModal style={[s.sheet, { paddingBottom: Math.max(20, i.bottom + 12) }]}><View style={s.grab} /><ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 14 }} keyboardShouldPersistTaps="handled">{title && <H>{title}</H>}{children}</ScrollView></View>
      </View>
    </Modal>
  );
}
/** Centered pop-up for a decision or one piece of big news. */
export function Dialog({ open, onClose, icon, title, text, children, foot }: { open: boolean; onClose: () => void; icon: IconName; title: string; text?: string; children: ReactNode; foot?: string }) {
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={[s.frame, { justifyContent: 'center', padding: 28 }]}><Pressable accessibilityLabel="বন্ধ করুন" style={s.scrim} onPress={onClose} />
        <View accessibilityViewIsModal style={s.dialog}><View style={s.dialogIcon}><Icon name={icon} size={30} c={color.textBrand} /></View><H center>{title}</H>{!!text && <T v="small" c={color.text2} center>{text}</T>}<View style={{ alignSelf: 'stretch', gap: 6, paddingTop: 4 }}>{children}</View>{!!foot && <T v="caption" c={color.text2} center>{foot}</T>}</View>
      </View>
    </Modal>
  );
}
/** One-line message on home that the user can close. */
export function Strip({ icon, text, action, onPress, onClose }: { icon: IconName; text: string; action?: string; onPress?: () => void; onClose: () => void }) {
  return (
    <View style={s.strip}><Icon name={icon} size={20} c={color.textBrand} /><T v="small" style={s.flex}>{text}</T>
      {action && <Pressable accessibilityRole="button" onPress={onPress} style={s.stripBtn}><T v="smallStrong" c={color.textBrand}>{action}</T></Pressable>}
      <Pressable accessibilityRole="button" accessibilityLabel="বার্তাটি বন্ধ করুন" onPress={onClose} style={s.stripX}><Icon name="x" size={20} c={color.textBrand} /></Pressable></View>
  );
}
export function Toaster() {
  const [m, setM] = useState<string | null>(null);
  const i = useSafeAreaInsets();
  useEffect(() => { let t: ReturnType<typeof setTimeout>; const off = onToast((x) => { setM(x); clearTimeout(t); t = setTimeout(() => setM(null), 2600); }); return () => { off(); clearTimeout(t); }; }, []);
  return m ? <View pointerEvents="none" role="alert" style={[s.toastWrap, { top: i.top + 68 }]}><View style={s.toast}><T v="small" c={color.onBrand} center>{m}</T></View></View> : null;
}

const s = StyleSheet.create({
  flex: { flex: 1 }, label: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: -6 },
  btn: { minHeight: 52, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 12, alignSelf: 'stretch' }, btnSmall: { minHeight: 44, paddingVertical: 8, alignSelf: 'auto' },
  link: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  note: { flexDirection: 'row', gap: 10, padding: 12, paddingHorizontal: 14, borderRadius: radius.note }, aiDot: { width: 32, height: 32, borderRadius: 16, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: color.infoSubtle, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  circle: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: 44, flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: color.surface, borderColor: color.borderStrong, borderWidth: 1, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: { backgroundColor: color.surface, borderRadius: radius.lg, ...shadowSm, padding: 14, paddingHorizontal: 16, gap: 12 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' }, rowTap: { minHeight: 48 }, dot: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  num: { width: 28, height: 28, borderRadius: 14, backgroundColor: color.brandSubtle, alignItems: 'center', justifyContent: 'center' },
  check: { flexDirection: 'row', gap: 10, paddingVertical: 10 }, box: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: color.borderStrong, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: color.surface, borderWidth: 1, borderRadius: radius.input, paddingHorizontal: 14 }, multi: { alignItems: 'flex-start', paddingVertical: 8 },
  field: { color: color.text, paddingVertical: 8, minWidth: 0, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) }, vline: { width: 1, height: 24, backgroundColor: color.border },
  steps: { flexDirection: 'row', gap: 6 }, step: { flex: 1, height: 5, borderRadius: 3, backgroundColor: color.border }, track: { height: 8, borderRadius: 4, backgroundColor: color.border, overflow: 'hidden' }, fill: { height: 8, borderRadius: 4, backgroundColor: color.brandStrong },
  avatar: { borderRadius: 999, backgroundColor: color.brandSubtle, alignItems: 'center', justifyContent: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 8, minHeight: 60 }, back: { width: 46, height: 46, borderRadius: 23, ...shadowSm, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  screen: { flex: 1, backgroundColor: color.page }, center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' }, cta: { backgroundColor: color.surface, borderTopWidth: 1, borderTopColor: color.border, paddingHorizontal: 16, paddingTop: 12, gap: 6 },
  frame: { flex: 1, justifyContent: 'flex-end', width: '100%', maxWidth: 480, alignSelf: 'center' }, scrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(18,23,23,0.5)' }, sheet: { backgroundColor: color.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 16, paddingTop: 10, gap: 14, maxHeight: '88%' }, grab: { width: 40, height: 5, borderRadius: 3, backgroundColor: color.borderStrong, alignSelf: 'center', marginBottom: 4 },
  dialog: { backgroundColor: color.surface, borderRadius: 24, padding: 22, alignItems: 'center', gap: 10, ...shadowLg }, dialogIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: color.brandSubtle, alignItems: 'center', justifyContent: 'center' },
  strip: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: color.brandSubtle, borderRadius: 14, paddingLeft: 14, minHeight: 52 }, stripBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 }, stripX: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  toastWrap: { position: 'absolute', left: 24, right: 24, alignItems: 'center' }, toast: { backgroundColor: color.text, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 10, ...shadow },
});
