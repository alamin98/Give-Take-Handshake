import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { color, shadowSm } from '@/theme/tokens';
import { kmBn, shortArea } from '@/lib/areas';
import { bn, DAY } from '@/lib/bn';
import { condOf } from '@/lib/labels';
import { Post, services } from '@/services';
import { Icon } from './Icon';
import { Btn, Photo, T, Tag } from './ui';

export const daysLeft = (p: Post) => `${bn(Math.max(0, Math.ceil((p.expiresAt - services.now()) / DAY)))} দিন বাকি`;

/** V3.3 item card: photo first, then only what helps to decide. */
export function PostCard({ post, onShare, preview }: { post: Post; onShare?: () => void; preview?: boolean }) {
  const open = () => router.push(`/item/${post.id}`);
  return (
    <View style={s.card}>
      <Pressable accessibilityRole="link" accessibilityLabel={post.title} disabled={preview} onPress={open} style={({ pressed }) => pressed && { opacity: 0.9 }}>
        <Photo src={post.photos[0]} label={post.title} style={s.photo} />
        <View style={[s.badge, { left: 12 }]}><Icon name="clock" size={14} c={color.textBrand} /><T v="caption">{daysLeft(post)}</T></View>
        {post.photos.length > 1 && <View style={[s.badge, { right: 12 }]}><Icon name="image" size={14} c={color.text2} /><T v="caption">{bn(post.photos.length)}</T></View>}
        <View style={s.body}><T v="h3" lines={1}>{post.title}</T>
          <View style={s.tags}><Tag tone="ok" text={condOf(post.condition).tag} /><Tag icon="pin" text={`${shortArea(post.area)}${post.km !== undefined ? ` · ${kmBn(post.km)}` : ''}`} /></View>
          <T v="small" c={color.text2} lines={2}>{post.description}</T></View>
      </Pressable>
      <View style={s.foot}><Icon name="users" size={18} c={color.text2} /><T v="caption" c={color.text2} style={{ flex: 1 }}>{post.requestCount ? `${bn(post.requestCount)} জন চেয়েছেন` : 'এখনো কেউ চাননি'}</T>
        {!preview && <><Pressable accessibilityRole="button" accessibilityLabel="শেয়ার" onPress={onShare} style={s.share}><Icon name="share" size={20} /></Pressable><Btn small title="নিতে চাই" onPress={open} style={{ borderRadius: 999, paddingHorizontal: 20 }} /></>}</View>
    </View>
  );
}
const s = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: 20, overflow: 'hidden', ...shadowSm }, photo: { width: '100%', height: 200 },
  badge: { position: 'absolute', top: 12, flexDirection: 'row', gap: 5, alignItems: 'center', backgroundColor: color.surface, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  body: { padding: 16, paddingTop: 12, paddingBottom: 4, gap: 7 }, tags: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' }, foot: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, paddingLeft: 16, paddingTop: 8 },
  share: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: color.subtle },
});
