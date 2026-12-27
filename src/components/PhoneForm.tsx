import { useState } from 'react';
import { View } from 'react-native';
import { bn, en } from '@/lib/bn';
import { color } from '@/theme/tokens';
import { Icon } from './Icon';
import { Check, Input, T } from './ui';

/** Accepts Bangla or Latin digits, with or without +88 or the first 0. */
export const cleanPhone = (v: string) => { let d = en(v).replace(/\D/g, ''); if (d.startsWith('880')) d = d.slice(2); if (d.startsWith('1')) d = `0${d}`; return d.slice(0, 11); };
export const validPhone = (d: string) => /^01[3-9]\d{8}$/.test(d);
export function usePhone(start = '') {
  const [v, setV] = useState(start), [wa, setWa] = useState(true), [left, setLeft] = useState(false);
  const d = cleanPhone(v), bad = (left || d.length === 11) && d.length > 0 && !validPhone(d);
  const field = (
    <View style={{ gap: 6 }}><T v="small">মোবাইল নম্বর</T>
      <Input value={bn(v)} onChangeText={(x) => setV(en(x).replace(/[^\d+ -]/g, '').slice(0, 16))} onEndEditing={() => setLeft(true)} keyboardType="phone-pad" autoComplete="tel" placeholder="০১৭XXXXXXXX" bad={bad} accessibilityLabel="মোবাইল নম্বর" />
      {bad ? <View style={{ flexDirection: 'row', gap: 6 }}><Icon name="info" size={18} c={color.textDanger} /><T v="small" c={color.textDanger} style={{ flex: 1 }}>{d.length < 11 ? 'নম্বরটি অসম্পূর্ণ। ' : 'নম্বরটি ঠিক নয়। '}০১ দিয়ে শুরু ১১ সংখ্যা লিখুন।</T></View> : <T v="small" c={color.text2}>১১ সংখ্যার নম্বর, শুরুতে ০ সহ</T>}
      <Check on={wa} onChange={setWa}>এই নম্বরে WhatsApp আছে</Check></View>);
  return { field, value: d, ok: validPhone(d), whatsapp: wa };
}
