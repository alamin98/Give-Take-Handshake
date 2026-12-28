import { router, useLocalSearchParams } from 'expo-router';
import { Btn, Note, Result } from '@/components/ui';
import { services } from '@/services';
import { ofBn } from '@/lib/bn';
import { useQuery } from '@/state/useQuery';

export default function Done() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useQuery(async () => services.posts.get((await services.requests.get(id)).postId), [id]);
  return <Result icon="heart" tone="ok" title="জিনিসটি আপনার হলো!" text={data ? (data.thanks ? `আপনার ধন্যবাদ ${ofBn(data.donorName)} কাছে পৌঁছে গেছে।`.replace(/([ািীুূেো])ের/, '$1র') : `${data.donorName}কে জানানো হয়েছে।`) : undefined} cta={<><Btn title="হোমে যান" onPress={() => router.dismissTo('/home')} /><Btn kind="ghost" title="সমস্যা হলে জানান" onPress={() => router.push(data ? `/report?post=${data.id}&user=${data.donorId}&name=${data.donorName}` : '/help')} /></>}><Note tone="brand" icon="gift">আপনার ঘরেও কি এমন কিছু আছে, যা অন্য কারো কাজে লাগবে?</Note></Result>;
}
