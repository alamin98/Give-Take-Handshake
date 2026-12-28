import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Rect } from 'react-native-svg';
import { Rings } from '@/components/Pattern';
import { T } from '@/components/ui';
import { color, fit } from '@/theme/tokens';

const S = fit(1), native = Platform.OS !== 'web';
const Ring = ({ c }: { c: string }) => <Svg width={88.7 * S} height={61.4 * S} viewBox="0 0 88.7 61.4"><Rect x={6.82} y={6.82} width={75.06} height={47.76} rx={23.88} stroke={c} strokeWidth={13.64} fill="none" /></Svg>;

/** R0 splash. Two rings, giver and receiver, come together and link. Then: first visit to welcome, later visits home. */
export default function Splash() {
  const [link] = useState(() => new Animated.Value(0)), [name] = useState(() => new Animated.Value(0)), [bg] = useState(() => new Animated.Value(0)), [pop] = useState(() => new Animated.Value(1));
  useEffect(() => {
    let on = true;
    const leave = async () => { const seen = await AsyncStorage.getItem('handshake-seen').catch(() => null); if (on) router.replace(seen ? '/home' : '/welcome'); };
    const to = (v: Animated.Value, toValue: number, duration: number, delay = 0, easing = Easing.out(Easing.cubic)) => Animated.timing(v, { toValue, duration, delay, easing, useNativeDriver: native });
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((still) => {
      if (!on) return;
      if (still) { [link, name, bg].forEach((v) => v.setValue(1)); setTimeout(leave, 900); return; }
      Animated.parallel([
        to(bg, 1, 1500),
        Animated.sequence([to(link, 1, 720, 150, Easing.out(Easing.back(1.3))), to(pop, 1.07, 130), to(pop, 1, 220)]),
        to(name, 1, 420, 780),
      ]).start(() => setTimeout(leave, 350));
    });
    return () => { on = false; };
  }, [link, name, bg, pop]);
  const move = (from: number) => link.interpolate({ inputRange: [0, 1], outputRange: [from * S, 0] });
  const turn = (from: string) => link.interpolate({ inputRange: [0, 1], outputRange: [from, '0deg'] });
  const show = link.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' });
  return (
    <View style={s.page}>
      <StatusBar style="light" />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: bg.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }), transform: [{ scale: bg.interpolate({ inputRange: [0, 1], outputRange: [1.14, 1] }) }] }]}><Rings /></Animated.View>
      <Animated.View accessibilityLabel="Handshake" style={{ width: 150.1 * S, height: 61.4 * S, transform: [{ scale: pop }] }}>
        <Animated.View style={{ position: 'absolute', left: 0, opacity: show, transform: [{ translateX: move(-110) }, { rotate: turn('-35deg') }] }}><Ring c={color.border} /></Animated.View>
        <Animated.View style={{ position: 'absolute', right: 0, opacity: show, transform: [{ translateX: move(110) }, { rotate: turn('35deg') }] }}><Ring c={color.accent} /></Animated.View>
      </Animated.View>
      <Animated.View style={{ opacity: name, transform: [{ translateY: name.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}><T v="h1" c={color.onBrand} style={{ fontSize: fit(35) }}>Handshake</T></Animated.View>
    </View>
  );
}
const s = StyleSheet.create({ page: { flex: 1, backgroundColor: color.brandStrong, alignItems: 'center', justifyContent: 'center', gap: 22, overflow: 'hidden' } });
