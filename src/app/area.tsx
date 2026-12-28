import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AreaMap } from '@/components/AreaMap';
import { Icon } from '@/components/Icon';
import { Btn, Chip, goBack, T, TopBar } from '@/components/ui';
import { placeOf, PLACES } from '@/lib/areas';
import { services } from '@/services';
import { setDraft, setFilter, useDraft, useFilter } from '@/state/draft';
import { toast } from '@/state/toast';
import { useMe } from '@/state/useQuery';
import { color, shadowLg } from '@/theme/tokens';

/** Choose an area by moving the map under the pin. Used for the feed (and profile) and for a new post. */
export default function Area() {
  const { for: use = 'feed' } = useLocalSearchParams<{ for?: string }>(), post = use === 'post', d = useDraft(), f = useFilter(), { data: me } = useMe(), i = useSafeAreaInsets();
  const start = post ? d.area : f.area; const [at, setAt] = useState(() => placeOf(start)), [open, setOpen] = useState(true), [n, setN] = useState(0);
  const chips = useRef<React.ComponentRef<typeof ScrollView>>(null), xs = useRef<Record<string, number>>({});
  useEffect(() => { const t = setTimeout(() => chips.current?.scrollTo({ x: Math.max(0, (xs.current[at.name] ?? 0) - 100), animated: true }), 80); return () => clearTimeout(t); }, [at]);
  const done = async () => {
    if (post) setDraft({ area: `${at.name}, ঢাকা` });
    else { setFilter({ area: at.name }); if (me) await services.auth.saveArea(at.name).catch(() => {}); toast(`এলাকা এখন ${at.name}`); }
    goBack();
  };
  return (
    <View style={{ flex: 1, backgroundColor: color.page, paddingTop: i.top }}>
      <TopBar title={post ? 'কোথা থেকে নিতে আসবে?' : 'আপনার এলাকা'} />
      <AreaMap key={n} start={n ? at.name : start} onChange={(p, ok) => { setAt(p); setOpen(ok); }} />
      <View style={[s.card, { paddingBottom: Math.max(16, i.bottom + 8) }]}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><View style={s.dot}><Icon name="pin" c={color.textBrand} /></View><View style={{ flex: 1 }}><T v="h3">{open ? `${at.name}, ঢাকা` : 'এখানে এখনো চালু হয়নি'}</T><T v="small" c={color.text2}>{open ? 'শুধু এলাকার নাম দেখানো হয়, সঠিক জায়গা নয়' : `সবচেয়ে কাছের এলাকা ${at.name}`}</T></View></View>
        <ScrollView ref={chips} horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>{PLACES.map((p) => <View key={p.name} onLayout={(e) => { xs.current[p.name] = e.nativeEvent.layout.x; }}><Chip label={p.name} on={open && p === at} onPress={() => { setAt(p); setOpen(true); setN(n + 1); }} /></View>)}</ScrollView>
        <Btn disabled={!open} title="এই এলাকা বেছে নিন" onPress={done} />
      </View>
    </View>
  );
}
const s = StyleSheet.create({ card: { backgroundColor: color.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: -22, padding: 16, paddingTop: 18, gap: 14, ...shadowLg }, dot: { width: 44, height: 44, borderRadius: 22, backgroundColor: color.brandSubtle, alignItems: 'center', justifyContent: 'center' } });
