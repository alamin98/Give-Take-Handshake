import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { color, shadow } from '@/theme/tokens';
import { agoBn, bn, DAY } from '@/lib/bn';
import { condOf } from '@/lib/labels';
import { Post, services } from '@/services';
import { Icon } from './Icon';
import { Avatar, Btn, Photo, T, Tag } from './ui';

export const daysLeft = (p: Post) => `${bn(Math.max(0, Math.ceil((p.expiresAt - services.now()) / DAY)))} দিন বাকি`;

export function Gallery({ photos, title }: { photos: string[]; title: string }) {
  const [a, b, c, ...rest] = photos;
  if (!b) return <Photo src={a} label={title} style={s.one} />;
  return (
    <View style={s.row}><Photo src={a} label={title} style={{ flex: c ? 2 : 1, borderRadius: 12 }} />
      {!c ? <Photo src={b} style={{ flex: 1, borderRadius: 12 }} /> : <View style={{ flex: 1, gap: 6 }}><Photo src={b} style={s.half} /><View style={{ flex: 1 }}><Photo src={c} style={s.half} />{rest.length > 0 && <View style={s.more}><T v="h3" c={color.onBrand}>+{bn(rest.length)}</T></View>}</View></View>}
    </View>
  );
}
export function PostCard({ post, onMenu, onShare, preview }: { post: Post; onMenu?: () => void; onShare?: () => void; preview?: boolean }) {
  const open = () => router.push(`/item/${post.id}`);
  return (
    <View style={s.card}>
      <View style={s.head}><Avatar name={post.donorName} /><View style={{ flex: 1 }}><T v="bodyStrong">{post.donorName}</T><T v="caption" c={color.text2}>{post.area.replace(', ঢাকা', '')} · {agoBn(post.createdAt, services.now())}</T></View>{!preview && onMenu && <Pressable accessibilityRole="button" accessibilityLabel="আরও" onPress={onMenu} style={s.icon}><Icon name="more" c={color.text2} /></Pressable>}</View>
      <Pressable accessibilityRole="link" accessibilityLabel={post.title} disabled={preview} onPress={open} style={{ gap: 8 }}>
        <Gallery photos={post.photos} title={post.title} />
        <T v="h3">{post.title}</T>
        <View style={s.tags}><Tag tone="ok" text={condOf(post.condition).tag} /><Tag tone="amber" icon="clock" text={daysLeft(post)} /></View>
        <T v="small" c={color.text2} lines={2}>{post.description}</T>
      </Pressable>
      <View style={s.foot}><Icon name="users" size={18} c={color.text2} /><T v="small" c={color.text2} style={{ flex: 1 }}>{post.requestCount ? `${bn(post.requestCount)} জন চেয়েছেন` : 'এখনো কেউ চাননি'}</T>
        {!preview && <><Pressable accessibilityRole="button" accessibilityLabel="শেয়ার" onPress={onShare} style={[s.icon, { backgroundColor: color.subtle }]}><Icon name="share" size={20} /></Pressable><Btn small title="আমি নিতে চাই" onPress={open} style={{ borderRadius: 999 }} /></>}</View>
    </View>
  );
}
const s = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: 16, borderWidth: 1, borderColor: color.border, padding: 12, gap: 10, ...shadow }, head: { flexDirection: 'row', alignItems: 'center', gap: 10 }, icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  one: { width: '100%', height: 232, borderRadius: 12 }, row: { flexDirection: 'row', gap: 6, height: 232 }, half: { flex: 1, borderRadius: 12 }, more: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 12, backgroundColor: 'rgba(18,23,23,0.5)', alignItems: 'center', justifyContent: 'center' },
  tags: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' }, foot: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
