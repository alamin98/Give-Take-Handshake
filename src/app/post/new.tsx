import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Icon } from '@/components/Icon';
import { AiNote, Btn, DEMO_PHOTOS, H, P, Photo, Row, Screen, Sheet, Stepper, T, Tag } from '@/components/ui';
import { bn } from '@/lib/bn';
import { services } from '@/services';
import { setDraft, useDraft } from '@/state/draft';
import { toast } from '@/state/toast';
import { color } from '@/theme/tokens';

const MAX = 5;
export default function NewPhotos() {
  const d = useDraft(); const [open, setOpen] = useState(false);
  const add = (x: string[]) => setDraft({ photos: [...d.photos, ...x.filter((p) => !d.photos.includes(p))].slice(0, MAX) });
  const camera = async () => { try { const p = await ImagePicker.requestCameraPermissionsAsync(); if (!p.granted) { toast('ক্যামেরার অনুমতি দিন, বা গ্যালারি থেকে নিন'); return; } const r = await ImagePicker.launchCameraAsync({ quality: 0.5 }); if (!r.canceled) { add(r.assets.map((a) => a.uri)); setOpen(false); } } catch { toast('ক্যামেরা খোলা গেল না'); } };
  const gallery = async () => { try { const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: MAX - d.photos.length, quality: 0.5 }); if (!r.canceled) { add(r.assets.map((a) => a.uri)); setOpen(false); } } catch { toast('গ্যালারি খোলা গেল না'); } };
  const none = !d.photos.length;
  return (
    <Screen title="নতুন পোস্ট" cta={<><Btn disabled={none} title="AI দিয়ে বিবরণ লিখুন" onPress={() => router.push('/post/ai')} /><Btn kind="ghost" title="নিজে লিখব" onPress={() => (none ? toast('আগে অন্তত একটি ছবি দিন') : router.push('/post/write'))} /></>}>
      <Stepper at={1} of={3} text="ধাপ ১/৩ · ছবি" /><H>জিনিসটির ছবি তুলুন</H><P>৩টি ছবি দিলে আগ্রহ বেশি হয়। প্রথম ছবিটি কভার হবে।</P>
      <View style={s.grid}>{d.photos.map((x, i) => <View key={x} style={s.cell}><Photo src={x} style={s.fill} />{i === 0 && <View style={s.cover}><T v="caption">কভার</T></View>}<Pressable accessibilityRole="button" accessibilityLabel={`ছবি ${bn(i + 1)} সরান`} hitSlop={8} onPress={() => setDraft({ photos: d.photos.filter((p) => p !== x) })} style={s.del}><Icon name="x" size={16} c={color.onBrand} /></Pressable></View>)}
        {d.photos.length < MAX && <Pressable accessibilityRole="button" accessibilityLabel="ছবি যোগ" onPress={() => setOpen(true)} style={[s.cell, s.add]}><Icon name="camera" c={color.textBrand} /><T v="smallStrong" c={color.textBrand}>ছবি যোগ</T></Pressable>}</View>
      <T v="small" c={color.text2}>{bn(d.photos.length)}/৫ ছবি</T>
      <AiNote title="বিবরণ লিখতে হবে না">AI ছবিতে যা দেখে শুধু তা লিখবে। বাকিটা আপনাকে জিজ্ঞেস করবে।</AiNote>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}><Tag icon="check" text="আলোতে তুলুন" /><Tag icon="check" text="পুরো জিনিস ফ্রেমে" /><Tag icon="check" text="দাগ বা সমস্যাও দেখান" /></View>
      <Sheet open={open} onClose={() => setOpen(false)} title="ছবি যোগ করুন"><Row icon="camera" title="ক্যামেরা" sub="এখনই তুলুন" onPress={camera} /><Row icon="image" title="গ্যালারি" sub="ফোনে থাকা ছবি" onPress={gallery} />{services.demo && <><T v="small" c={color.text2}>বা ডেমো ছবি নিন (AI এগুলো চেনে)</T><View style={s.grid}>{DEMO_PHOTOS.map((x) => { const on = d.photos.includes(x); return <Pressable key={x} accessibilityRole="button" accessibilityLabel={`ডেমো ছবি ${x.slice(5)}`} accessibilityState={{ selected: on }} onPress={() => (on ? setDraft({ photos: d.photos.filter((p) => p !== x) }) : add([x]))} style={[s.cell, on && { borderWidth: 3, borderColor: color.brandStrong, borderRadius: 14 }]}><Photo src={x} style={s.fill} /></Pressable>; })}</View></>}<Btn title={none ? 'বন্ধ করুন' : `${bn(d.photos.length)}টি ছবি নিন`} onPress={() => setOpen(false)} /></Sheet>
    </Screen>
  );
}
const s = StyleSheet.create({ grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, cell: { width: '31.5%', aspectRatio: 1 }, fill: { width: '100%', height: '100%', borderRadius: 12 }, add: { borderWidth: 2, borderStyle: 'dashed', borderColor: color.borderBrand, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: color.surface }, cover: { position: 'absolute', left: 6, top: 6, backgroundColor: color.surface, borderRadius: 999, paddingHorizontal: 8 }, del: { position: 'absolute', right: 4, top: 4, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(18,23,23,0.65)', alignItems: 'center', justifyContent: 'center' } });
