import { useState } from 'react';
import { View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { PostCard } from '@/components/PostCard';
import { Btn, Card, Check, H, P, Result, Screen, Skeleton, T } from '@/components/ui';
import { Icon, IconName } from '@/components/Icon';
import { bn, DAY } from '@/lib/bn';
import { Post, ServiceError, services } from '@/services';
import { resetDraft, useDraft } from '@/state/draft';
import { toast } from '@/state/toast';
import { errorText, useMe } from '@/state/useQuery';
import { color } from '@/theme/tokens';

export default function Preview() {
  const d = useDraft(), { data: me } = useMe(); const [ok, setOk] = useState(false), [busy, setBusy] = useState(false), [off, setOff] = useState(false), [sent, setSent] = useState(false);
  if (!sent && !d.photos.length) return <Redirect href="/home" />;
  const now = services.now();
  const send = async () => {
    if (busy) return; setBusy(true); setOff(false);
    try { const p = await services.posts.submit(d); setSent(true); router.dismissTo('/home'); router.push(`/post-status/${p.id}`); setTimeout(() => resetDraft(), 400); }
    catch (e) { if (e instanceof ServiceError && e.code === 'offline') setOff(true); else toast(errorText(e) || 'এখন করা গেল না। আবার চেষ্টা করুন।'); }
    finally { setBusy(false); }
  };
  if (off) return <Result bar="নতুন পোস্ট" icon="info" tone="off" title="ইন্টারনেট নেই" text="চিন্তা নেই, আপনার ছবি আর বিবরণ এখানেই আছে। নেট এলে আবার চাপুন।" cta={<><Btn busy={busy} title="আবার চেষ্টা করুন" onPress={send} /><Btn kind="ghost" title="পোস্টটি আবার দেখি" onPress={() => setOff(false)} /></>} />;
  const post = { ...d, id: 'preview', donorId: '', donorName: me?.name.split(' ')[0] ?? 'আপনি', donorGiven: me?.given ?? 0, status: 'live', createdAt: now, selectOpensAt: now + DAY, expiresAt: now + 14 * DAY, views: 0, shares: 0, requestCount: 0 } as unknown as Post;
  const Line = ({ i, a, b }: { i: IconName; a: string; b: string }) => <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Icon name={i} size={20} c={color.textBrand} /><T v="small" c={color.text2} style={{ flex: 1 }}>{a}</T><T v="small">{b}</T></View>;
  return (
    <Screen title="দেখে নিন" cta={<><T v="small" center c={color.text2}>পোস্টের পরও বিবরণ বদলাতে বা বন্ধ করতে পারবেন</T><Btn busy={busy} disabled={!ok} title="পোস্ট করুন" onPress={send} /></>}>
      <H>সব ঠিক আছে?</H><P>অন্যরা আপনার পোস্ট এভাবে দেখবেন</P>{me ? <PostCard post={post} preview /> : <Skeleton h={300} />}
      <Card><Line i="pin" a="এলাকা" b={d.area} /><Line i="clock" a="নিতে আসতে হবে" b={`বাছাইয়ের ${bn(d.pickupDays)} দিনের মধ্যে`} /><Line i="users" a="কখন বাছাই করবেন" b="২৪ ঘণ্টা পর থেকে" /><Line i="info" a="অনুরোধ না এলে" b="১৪ দিন পর বন্ধ হবে" /></Card>
      <Check on={ok} onChange={setOk}>আমি এর বদলে কোনো টাকা বা জিনিস নেব না</Check>
    </Screen>
  );
}
