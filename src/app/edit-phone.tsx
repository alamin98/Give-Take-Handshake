import { Btn, goBack, H, Note, P, Screen } from '@/components/ui';
import { usePhone } from '@/components/PhoneForm';
import { phoneBn } from '@/lib/bn';
import { services } from '@/services';
import { toast } from '@/state/toast';
import { useAction, useMe } from '@/state/useQuery';

export default function EditPhone() {
  const { data: me } = useMe(), p = usePhone(), { busy, act } = useAction();
  return <Screen title="ফোন নম্বর" cta={<Btn busy={busy} disabled={!p.ok} title="নম্বর সেভ করুন" onPress={() => act(() => services.auth.savePhone(p.value, p.whatsapp), () => { toast('নম্বর বদলেছে'); goBack(); })} />}><H>নতুন নম্বর দিন</H>{me?.phone && <P>এখন আছে: {phoneBn(me.phone)}</P>}{p.field}<Note>কেউ আপনাকে বেছে নিয়ে থাকলে তিনি নতুন নম্বরটিই দেখবেন।</Note></Screen>;
}
