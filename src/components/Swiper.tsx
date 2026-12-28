import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { fit } from '@/theme/tokens';
import { Photo } from './ui';

/** Swipe between photos; the small pictures below move it too. */
export function Swiper({ photos, at, onAt, title }: { photos: string[]; at: number; onAt: (i: number) => void; title: string }) {
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null), [w, setW] = useState(0), shown = useRef(at);
  useEffect(() => { if (w && shown.current !== at) { shown.current = at; ref.current?.scrollTo({ x: at * w, animated: true }); } }, [at, w]);
  return (
    <View style={s.box} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={64} onScroll={(e) => { const i = Math.round(e.nativeEvent.contentOffset.x / w), exact = Math.abs(e.nativeEvent.contentOffset.x - i * w) < 4; if (exact && i !== shown.current && photos[i]) { shown.current = i; onAt(i); } }}>{photos.map((x, i) => <Photo full key={x + i} src={x} label={i ? undefined : title} style={{ width: w, height: '100%' }} />)}</ScrollView>}
    </View>
  );
}
const s = StyleSheet.create({ box: { height: fit(290), borderRadius: 20, overflow: 'hidden' } });
