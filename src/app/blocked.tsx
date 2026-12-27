import { Btn, Card, Note, Row, Screen, Skeleton } from '@/components/ui';
import { services } from '@/services';
import { useAction, useQuery } from '@/state/useQuery';

export default function Blocked() {
  const { data } = useQuery(() => services.safety.blocked()), { act } = useAction();
  return <Screen title="ব্লক করা মানুষ">{!data ? <Skeleton h={80} /> : !data.length ? <Note tone="off">আপনি কাউকে ব্লক করেননি।</Note> : <Card>{data.map((u) => <Row key={u.id} icon="user" tone="off" title={u.name} right={<Btn small kind="secondary" title="ফেরান" onPress={() => act(() => services.safety.unblock(u.id))} />} />)}</Card>}</Screen>;
}
