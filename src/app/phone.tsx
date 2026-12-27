import { router, useLocalSearchParams } from 'expo-router';
import { Btn, H, Note, P, Screen, Stepper } from '@/components/ui';
import { usePhone } from '@/components/PhoneForm';
import { services } from '@/services';
import { useAction, useMe } from '@/state/useQuery';

export default function Phone() {
  const { intent = 'want', post } = useLocalSearchParams<{ intent?: string; post?: string }>();
  const give = intent === 'give', p = usePhone(), { busy, act } = useAction(), { data: me } = useMe();
  const next = give ? '/post/new' : me?.idStatus === 'approved' ? (post ? `/request/${post}` : '/home') : `/id${post ? `?post=${post}` : ''}`;
  return (
    <Screen title="ফোন নম্বর" cta={<Btn busy={busy} disabled={!p.ok} title="নম্বর ঠিক আছে" onPress={() => act(() => services.auth.savePhone(p.value, p.whatsapp), () => router.replace(next))} />}>
      <Stepper at={2} of={give ? 2 : 3} text={give ? 'ধাপ ২/২ · ফোন নম্বর' : 'ধাপ ২/৩ · ফোন নম্বর'} />
      <H>আপনার মোবাইল নম্বর দিন</H><P>{give ? 'আপনি যাকে বেছে নেবেন, শুধু তিনি এই নম্বর দেখবেন।' : 'শুধু বাছাই হলে দাতা এই নম্বর দেখবেন, অন্য কেউ নয়।'}</P>
      {p.field}<Note>কোনো OTP আসবে না, তাই নম্বরটি আরেকবার মিলিয়ে নিন।</Note>
    </Screen>
  );
}
