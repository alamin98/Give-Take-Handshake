import { View } from 'react-native';
import { router } from 'expo-router';
import { Btn, Card, Circle, H, P, ProblemCard, Row, Screen, Skeleton, T } from '@/components/ui';
import { agoBn } from '@/lib/bn';
import { Notice, services } from '@/services';
import { useMe, useQuery } from '@/state/useQuery';
import { color } from '@/theme/tokens';

export default function Notifications() {
  const { data: me } = useMe(), q = useQuery(() => services.notices.list(), [me?.id]);
  const unread = q.data?.some((n) => !n.read);
  const head = <View style={{ paddingHorizontal: 16, paddingVertical: 6, minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T v="h2" role="header">নোটিফিকেশন</T>{unread && <Btn small kind="ghost" title="সব পড়েছি" onPress={() => services.notices.markRead()} />}</View>;
  if (me === null) return <Screen header={head} center cta={<Btn title="লগইন করুন" onPress={() => router.push('/login?intent=want')} />}><Circle icon="bell" tone="brand" /><H center>লগইন করলে খবর পাবেন</H><P center>বাছাই হলে বা নতুন অনুরোধ এলে এখানে দেখাবে।</P></Screen>;
  if (q.error && !q.data) return <Screen header={head}><ProblemCard error={q.error} retry={q.retry} /></Screen>;
  if (!q.data) return <Screen header={head}><Skeleton h={150} r={16} /><Skeleton h={150} r={16} /></Screen>;
  if (!q.data.length) return <Screen header={head} center><Circle icon="bell" tone="off" /><H center>এখনো কোনো খবর নেই</H><P center>কিছু হলে সবার আগে এখানে জানাব।</P></Screen>;
  const day = new Date(services.now()).setHours(0, 0, 0, 0), groups: [string, Notice[]][] = [['আজ', q.data.filter((n) => n.at >= day)], ['আগে', q.data.filter((n) => n.at < day)]];
  return <Screen header={head}>{groups.filter(([, l]) => l.length).map(([t, l]) => <View key={t} style={{ gap: 8 }}><T v="small" c={color.text2}>{t}</T><Card style={{ gap: 6 }}>{l.map((n) => <Row key={n.id} icon={n.icon} tone={n.read ? 'off' : 'brand'} title={n.title} sub={`${n.body} · ${agoBn(n.at, services.now())}`} onPress={() => { void services.notices.markRead(n.id); if (n.href) router.navigate(n.href); }} />)}</Card></View>)}</Screen>;
}
