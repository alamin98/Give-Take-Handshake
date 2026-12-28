import Svg, { G, Rect } from 'react-native-svg';
import { StyleSheet } from 'react-native';
import { color } from '@/theme/tokens';

/** The big soft rings behind the logo, copied from Figma "R0 · স্প্ল্যাশ" (390 x 844). */
const RINGS = [
  { x: 33.2, y: -106, w: 317.8, h: 184.1, a: 45.45, r: 92, o: 0.14 }, { x: 272, y: -175, w: 403.5, h: 176.8, a: 45.45, r: 88.4, o: 0.31 },
  { x: 274.3, y: 593, w: 289.8, h: 167.7, a: 45.35, r: 83.9, o: 0.16 }, { x: -55, y: 553.5, w: 468.6, h: 185.1, a: 45.35, r: 92.5, o: 0.16 },
];
const W = 40.9;
export function Rings({ box = '0 0 390 844', tint = color.brand, boost = 1 }: { box?: string; tint?: string; boost?: number }) {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox={box} preserveAspectRatio="xMidYMid slice" pointerEvents="none">
      {RINGS.map((q) => <G key={q.x} transform={`translate(${q.x} ${q.y}) rotate(${q.a})`}><Rect x={W / 2} y={W / 2} width={q.w - W} height={q.h - W} rx={Math.max(0, q.r - W / 2)} stroke={tint} strokeOpacity={Math.min(1, q.o * boost)} strokeWidth={W} fill="none" /></G>)}
    </Svg>
  );
}
