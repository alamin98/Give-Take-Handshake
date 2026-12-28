import { Giving } from '@/components/Giving';
import { Screen } from '@/components/ui';
import { useMe } from '@/state/useQuery';
/** A receiver's own donations, reached from the profile. */
export default function MyGives() { const { data: me } = useMe(); return <Screen title="আমার দান"><Giving me={me} /></Screen>; }
