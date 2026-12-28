import { Linking, View } from 'react-native';
import { router } from 'expo-router';
import { services } from '@/services';
import { phoneBn } from '@/lib/bn';
import { toast } from '@/state/toast';
import { color } from '@/theme/tokens';
import { Avatar, Btn, Card, T } from './ui';

/** Opens the phone's own call, SMS or WhatsApp screen. Demo numbers are never dialled. */
export function reach(how: 'call' | 'sms' | 'whatsapp', phone: string, text = '') {
  if (services.demo) return toast('ডেমো নম্বর। আসল অ্যাপে এখানে ফোন খুলবে।');
  const t = encodeURIComponent(text), url = how === 'call' ? `tel:${phone}` : how === 'sms' ? `sms:${phone}${t ? `?body=${t}` : ''}` : `https://wa.me/88${phone}${t ? `?text=${t}` : ''}`;
  Linking.openURL(url).catch(() => toast('খোলা গেল না। নম্বরটি দেখে নিজে ফোন করুন।'));
}
export function Contact({ name, sub, phone, onMessage, onWrong, report }: { name: string; sub: string; phone: string; onMessage: () => void; onWrong: () => void; report: string }) {
  return (
    <Card><View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Avatar name={name} size={48} /><View style={{ flex: 1 }}><T v="h3">{name}</T><T v="small" c={color.text2}>{sub}</T><T v="bodyStrong" style={{ letterSpacing: 0.3 }}>{phoneBn(phone)}</T></View></View>
      <View style={{ flexDirection: 'row', gap: 10 }}><Btn title="ফোন করুন" onPress={() => reach('call', phone)} style={{ flex: 1 }} /><Btn kind="secondary" title="মেসেজ দিন" onPress={onMessage} style={{ flex: 1 }} /></View>
      <View style={{ flexDirection: 'row', gap: 10 }}><Btn small kind="ghost" title="নম্বর ভুল?" onPress={onWrong} style={{ flex: 1 }} /><Btn small kind="ghost" title="রিপোর্ট করুন" onPress={() => router.push(report)} style={{ flex: 1 }} /></View></Card>
  );
}
export const SAFE = 'দিনের আলোয়, লোকজন আছে এমন জায়গায় দেখা করুন। টাকা চাইলে দেবেন না।';
