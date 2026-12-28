import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, PanResponder, Platform, Pressable, StyleSheet, View } from 'react-native';
import * as Location from 'expo-location';
import { nearest, OPEN_KM, Place, placeOf, PLACES } from '@/lib/areas';
import { toast } from '@/state/toast';
import { color, shadow, shadowSm } from '@/theme/tokens';
import { Icon } from './Icon';
import { T } from './ui';

/**
 * A small map without any paid service or key: OpenStreetMap pictures laid out by hand, so it is the same code on
 * Android, iPhone and web. If the pictures cannot load, the area names still work.
 * OpenStreetMap's own server is for light use only. Before a big launch, point TILES at another host.
 */
const TILES = 'https://tile.openstreetmap.org';
const HEADERS = Platform.OS === 'web' ? undefined : { 'User-Agent': 'HandshakeApp/0.2 (+https://github.com/alamin98/Give-Take-Handshake)' };
const TS = 192, MIN = 13, MAX = 16;
type Pt = { x: number; y: number };
/** World position from 0 to 1. */
const project = (lat: number, lng: number): Pt => { const s = Math.sin((lat * Math.PI) / 180); return { x: (lng + 180) / 360, y: 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI) }; };
const unproject = (p: Pt) => ({ lat: (Math.atan(Math.sinh(Math.PI * (1 - 2 * p.y))) * 180) / Math.PI, lng: p.x * 360 - 180 });

export function AreaMap({ start, onChange }: { start: string; onChange: (p: Place, open: boolean) => void }) {
  const first = placeOf(start);
  const [c, setC] = useState(() => project(first.lat, first.lng)), [z, setZ] = useState(14), [box, setBox] = useState({ w: 0, h: 0 }), [drag, setDrag] = useState(false), [finding, setFinding] = useState(false);
  const world = TS * 2 ** z, live = useRef({ c, world }), from = useRef(c);
  live.current = { c, world };
  const pickAt = (p: Pt) => { const n = nearest(unproject(p)); onChange(n.place, n.km <= OPEN_KM); return n; };
  const jump = (lat: number, lng: number) => { const p = project(lat, lng); setC(p); return pickAt(p); };
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > 4,
    onPanResponderGrant: () => { from.current = live.current.c; setDrag(true); },
    onPanResponderMove: (_, g) => setC({ x: from.current.x - g.dx / live.current.world, y: from.current.y - g.dy / live.current.world }),
    onPanResponderRelease: () => { setDrag(false); pickAt(live.current.c); }, onPanResponderTerminate: () => { setDrag(false); pickAt(live.current.c); },
    onPanResponderTerminationRequest: () => false,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);
  const locate = async () => {
    setFinding(true);
    try {
      const p = await Location.requestForegroundPermissionsAsync();
      if (!p.granted) { toast('লোকেশনের অনুমতি দেননি, মানচিত্র টেনে বেছে নিন'); return; }
      const at = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const n = nearest({ lat: at.coords.latitude, lng: at.coords.longitude });
      if (n.km > 15) { toast('আপনি এখন চালু এলাকার অনেক দূরে আছেন'); return; }
      jump(at.coords.latitude, at.coords.longitude);
    } catch { toast('লোকেশন পাওয়া গেল না, মানচিত্র টেনে বেছে নিন'); } finally { setFinding(false); }
  };
  const left = c.x * world - box.w / 2, top = c.y * world - box.h / 2, tiles: { x: number; y: number }[] = [];
  if (box.w) for (let x = Math.floor(left / TS); x * TS < left + box.w; x++) for (let y = Math.floor(top / TS); y * TS < top + box.h; y++) tiles.push({ x, y });
  const now = nearest(unproject(c)).place;
  return (
    <View accessibilityLabel="এলাকার মানচিত্র" style={s.map} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <View style={[StyleSheet.absoluteFill, Platform.OS === 'web' && ({ touchAction: 'none', userSelect: 'none', cursor: drag ? 'grabbing' : 'grab' } as object)]} {...pan.panHandlers}>
        {tiles.map((t) => <Image key={`${z}/${t.x}/${t.y}`} accessible={false} source={{ uri: `${TILES}/${z}/${t.x}/${t.y}.png`, headers: HEADERS }} style={{ position: 'absolute', left: Math.round(t.x * TS - left), top: Math.round(t.y * TS - top), width: TS + 0.5, height: TS + 0.5, pointerEvents: 'none' }} fadeDuration={120} />)}
        <View pointerEvents="none" style={s.soft} />
        {PLACES.map((p) => { const q = project(p.lat, p.lng), on = p === now; return (
          <Pressable key={p.name} accessibilityRole="button" accessibilityLabel={`মানচিত্রে ${p.name}`} hitSlop={6} onPress={() => jump(p.lat, p.lng)} style={[s.tag, { left: q.x * world - left - 60, top: q.y * world - top - 15 }]}><View style={[s.tagIn, on && { backgroundColor: color.brandStrong }]}><T v="caption" c={on ? color.onBrand : color.text}>{p.name}</T></View></Pressable>); })}
      </View>
      <View pointerEvents="none" style={[s.pin, { transform: [{ translateY: drag ? -10 : 0 }] }]}><View style={s.pinHead}><Icon name="pin" size={24} c={color.onBrand} /></View><View style={s.pinLeg} /></View>
      <View pointerEvents="none" style={s.pinDot} />
      <View style={s.tools}>
        <Pressable accessibilityRole="button" accessibilityLabel="কাছে আনুন" disabled={z === MAX} onPress={() => setZ(z + 1)} style={[s.tool, z === MAX && { opacity: 0.5 }]}><Icon name="plus" size={22} /></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="দূরে নিন" disabled={z === MIN} onPress={() => setZ(z - 1)} style={[s.tool, z === MIN && { opacity: 0.5 }]}><Icon name="minus" size={22} /></Pressable>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="আমি এখন যেখানে আছি" onPress={locate} disabled={finding} style={s.here}>{finding ? <ActivityIndicator color={color.textBrand} /> : <Icon name="target" size={20} c={color.textBrand} />}<T v="smallStrong" c={color.textBrand}>আমি এখন যেখানে আছি</T></Pressable>
      <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')} style={s.credit}><T v="caption" c={color.text2} style={{ fontSize: 11, lineHeight: 15 }}>© OpenStreetMap</T></Pressable>
    </View>
  );
}
const s = StyleSheet.create({
  map: { flex: 1, minHeight: 240, overflow: 'hidden', backgroundColor: '#e9eeec' }, soft: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(247,248,248,0.22)' },
  tag: { position: 'absolute', width: 120, height: 30, alignItems: 'center', justifyContent: 'center' }, tagIn: { backgroundColor: color.surface, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, ...shadowSm },
  pin: { position: 'absolute', left: '50%', top: '50%', marginLeft: -24, marginTop: -78, width: 48, height: 62, alignItems: 'center' }, pinHead: { width: 48, height: 48, borderRadius: 24, backgroundColor: color.brandStrong, borderWidth: 3, borderColor: color.surface, alignItems: 'center', justifyContent: 'center', ...shadow }, pinLeg: { width: 3, height: 14, backgroundColor: color.brandStrong, borderRadius: 2 },
  pinDot: { position: 'absolute', left: '50%', top: '50%', marginLeft: -5, marginTop: -21, width: 10, height: 5, borderRadius: 5, backgroundColor: 'rgba(18,23,23,0.3)' },
  tools: { position: 'absolute', right: 14, top: 14, backgroundColor: color.surface, borderRadius: 14, ...shadow }, tool: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  here: { position: 'absolute', alignSelf: 'center', bottom: 34, flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: color.surface, borderRadius: 999, minHeight: 46, paddingHorizontal: 18, ...shadow }, credit: { position: 'absolute', left: 6, top: 6, backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 6, paddingHorizontal: 5 },
});
