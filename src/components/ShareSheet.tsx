import { Linking, Platform, Pressable, Share, StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as ExpoLinking from 'expo-linking';
import { color } from '@/theme/tokens';
import { Post, services } from '@/services';
import { toast } from '@/state/toast';
import { Icon, IconName } from './Icon';
import { Btn, P, Photo, Sheet, T } from './ui';

export const webLink = (path: string) => {
  const base = process.env.EXPO_PUBLIC_WEB_URL;
  return base ? `${base}${path}` : Platform.OS === 'web' ? ExpoLinking.createURL(path) : `handshake:/${path}`;
};
export function ShareSheet({ post, onClose }: { post: Post | null; onClose: () => void }) {
  if (!post) return null;
  const link = webLink(`/item/${post.id}`), text = `বিনামূল্যে: ${post.title}, ${post.area}। দরকার হলে দেখুন: ${link}`;
  const open = async (url: string) => { try { await Linking.openURL(url); void services.posts.countShare(post.id); onClose(); } catch { toast('অ্যাপটি এই ফোনে নেই'); } };
  const other = async () => { try { await Share.share({ message: text }); void services.posts.countShare(post.id); } catch { await copy(); } };
  const copy = async () => { await Clipboard.setStringAsync(link); toast('লিংক কপি হয়েছে'); };
  const items: [string, IconName, string, () => void][] = [
    ['WhatsApp', 'phone', color.successSubtle, () => open(`https://wa.me/?text=${encodeURIComponent(text)}`)],
    ['Facebook', 'users', color.infoSubtle, () => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`)],
    ['এসএমএস', 'inbox', color.subtle, () => open(`sms:${Platform.OS === 'ios' ? '&' : '?'}body=${encodeURIComponent(text)}`)],
    ['অন্য অ্যাপ', 'share', color.brandSubtle, other],
  ];
  return (
    <Sheet open onClose={onClose} title="শেয়ার করুন">
      <P>আত্মীয় বা ফেসবুক গ্রুপে পাঠান, কারো কাজে লাগতে পারে।</P>
      <View style={s.item}><Photo src={post.photos[0]} style={{ width: 56, height: 56, borderRadius: 10 }} /><View style={{ flex: 1 }}><T v="bodyStrong">{post.title}</T><T v="small" c={color.text2}>{post.area} · বিনামূল্যে</T></View></View>
      <View style={{ flexDirection: 'row' }}>{items.map(([l, i, bg, f]) => <Pressable key={l} accessibilityRole="button" accessibilityLabel={l} onPress={f} style={s.app}><View style={[s.dot, { backgroundColor: bg }]}><Icon name={i} c={color.textBrand} /></View><T v="caption" center>{l}</T></Pressable>)}</View>
      <Btn kind="secondary" title="লিংক কপি" onPress={copy} /><Btn kind="ghost" title="বাতিল" onPress={onClose} />
    </Sheet>
  );
}
const s = StyleSheet.create({ item: { flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 1, borderColor: color.border, borderRadius: 14, padding: 10 }, app: { flex: 1, alignItems: 'center', gap: 6 }, dot: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' } });
