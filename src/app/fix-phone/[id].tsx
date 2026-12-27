import { router, useLocalSearchParams } from 'expo-router';
import { Btn, H, Note, P, Screen, T } from '@/components/ui';
import { usePhone } from '@/components/PhoneForm';
import { phoneBn } from '@/lib/bn';
import { services } from '@/services';
import { toast } from '@/state/toast';
import { useAction, useMe } from '@/state/useQuery';

export default function FixPhone() {
  const { id } = useLocalSearchParams<{ id: string }>(), { data: me } = useMe(), p = usePhone(), { busy, act } = useAction();
  const done = () => { toast('দাতাকে জানানো হয়েছে'); router.replace(`/selected/${id}`); };
  return (
    <Screen title="ফোন নম্বর" cta={<><Btn busy={busy} disabled={!p.ok} title="নতুন নম্বর পাঠান" onPress={() => act(() => services.handover.fixNumber(id, p.value), done)} /><Btn kind="ghost" title="নম্বর ঠিক আছে, ফোন চালু করেছি" onPress={() => act(() => services.handover.fixNumber(id), done)} /></>}>
      <H>দাতা আপনাকে ফোনে পাচ্ছেন না</H><P>২৪ ঘণ্টার মধ্যে নম্বর ঠিক না করলে জিনিসটি অন্য কেউ পেতে পারেন।</P>
      {me?.phone && <T>এখন দেওয়া আছে: {phoneBn(me.phone)}</T>}{p.field}<Note>ফোন বন্ধ ছিল? নম্বর একই থাকলে শুধু জানিয়ে দিন।</Note>
    </Screen>
  );
}
