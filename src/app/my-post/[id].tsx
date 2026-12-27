import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '@/components/Icon';
import { ShareSheet } from '@/components/ShareSheet';
import { AiNote, Btn, Card, H, Loading, Note, P, Photo, Problem, Row, Screen, Sheet, T, Tag } from '@/components/ui';
import { bn, whenBn } from '@/lib/bn';
import { Post, services } from '@/services';
import { editPost } from '@/state/draft';
import { toast } from '@/state/toast';
import { useAction, useQuery } from '@/state/useQuery';
import { color } from '@/theme/tokens';

/** D6 and D6.1 (expired). */
export default function MyPost() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { data: p, error, loading, retry } = useQuery(() => services.posts.get(id), [id]); const [share, setShare] = useState<Post | null>(null), [del, setDel] = useState(false), { busy, act } = useAction();
  if (loading) return <Loading title="আমার পোস্ট" />;
  if (!p) return <Problem title="আমার পোস্ট" error={error} retry={retry} />;
  const now = services.now(), open = now >= p.selectOpensAt, live = p.status === 'live', paused = p.status === 'paused';
  const sheet = <><ShareSheet post={share} onClose={() => setShare(null)} /><Sheet open={del} onClose={() => setDel(false)}><H>পোস্টটি মুছে ফেলবেন?</H><P>{p.requestCount ? `${bn(p.requestCount)} জন অপেক্ষায় আছেন, তাদের জানিয়ে দেওয়া হবে।` : 'এটা ফেরানো যাবে না।'}</P><Btn kind="danger" busy={busy} title="হ্যাঁ, মুছে ফেলুন" onPress={() => act(() => services.posts.remove(id), () => { setDel(false); toast('পোস্ট মুছে ফেলা হয়েছে'); router.dismissTo('/home'); })} /><Btn kind="ghost" title="থাক" onPress={() => setDel(false)} /></Sheet></>;
  if (p.status === 'expired') return (
    <Screen title="আমার পোস্ট" cta={<><Btn busy={busy} title="আবার চালু করুন" onPress={() => act(() => services.posts.renew(id), () => toast('পোস্ট আবার চালু হয়েছে'))} /><Btn kind="ghost" title="পোস্ট মুছে ফেলুন" onPress={() => setDel(true)} /></>}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Photo src={p.photos[0]} style={{ width: 72, height: 72, borderRadius: 12 }} /><View style={{ alignItems: 'flex-start', gap: 4 }}><T v="bodyStrong">{p.title}</T><Tag icon="clock" text="মেয়াদ শেষ" /></View></View>
      <H>১৪ দিনে কোনো অনুরোধ আসেনি</H><P>চিন্তা নেই, ছোট কিছু বদলালে প্রায়ই অনুরোধ আসে।</P><AiNote title="AI-এর পরামর্শ">আরও আলোতে সামনের ছবি দিন। নামে ধরন আর বছর লিখুন। ফেসবুক গ্রুপে শেয়ার করুন।</AiNote><Btn kind="secondary" title="ছবি বা লেখা বদলান" onPress={() => editPost(p)} />{sheet}
    </Screen>);
  return (
    <Screen title="আমার পোস্ট" right={<Btn small kind="secondary" title="শেয়ার" onPress={() => setShare(p)} style={{ borderRadius: 999 }} />} cta={p.status === 'reserved' ? <Btn title="দেখা করার কাজ" onPress={() => router.push(`/handover/${id}`)} /> : live && p.requestCount ? <Btn kind={open ? 'primary' : 'secondary'} title={open ? 'অনুরোধ দেখে বাছাই করুন' : 'অনুরোধগুলো দেখুন'} onPress={() => router.push(`/choose/${id}`)} /> : paused ? <Btn busy={busy} title="আবার চালু করুন" onPress={() => act(() => services.posts.setPaused(id, false), () => toast('পোস্ট আবার চালু'))} /> : undefined}>
      <Photo src={p.photos[0]} style={{ width: '100%', height: 220, borderRadius: 16 }} /><H>{p.title}</H>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}><Tag tone={live ? 'ok' : 'off'} icon={live ? 'check' : 'clock'} text={live ? 'চালু আছে' : paused ? 'থামানো আছে' : 'বাছাই হয়েছে'} /><Tag icon="users" text={`${bn(p.views)} জন দেখেছেন`} /><Tag icon="share" text={`${bn(p.shares)} বার শেয়ার`} /></View>
      <Card><View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Icon name="users" c={color.textBrand} /><T v="bodyStrong">{p.requestCount ? `${bn(p.requestCount)} জন চেয়েছেন` : 'এখনো কেউ চাননি'}</T></View><T v="small" c={color.text2}>{open ? 'এখন একজনকে বেছে নিতে পারবেন।' : `${whenBn(p.selectOpensAt, now)} বাছাই খুলবে, যাতে আরও কয়েকজন দেখার সময় পান।`}</T></Card>
      <T c={color.text2}>{p.description}</T>
      {(live || paused) && <Card style={{ gap: 4 }}><Row icon="sparkle" title="বিবরণ বদলান" onPress={() => editPost(p)} />{live && <Row icon="clock" title="কিছুদিন থামিয়ে রাখুন" onPress={() => act(() => services.posts.setPaused(id, true), () => toast('থামানো হয়েছে, কেউ দেখবে না'))} />}<Row icon="x" tone="bad" title="পোস্ট মুছে ফেলুন" onPress={() => setDel(true)} /></Card>}
      {paused && <Note tone="off">থামানো থাকলে নতুন কেউ দেখবে না, আগের অনুরোধ থাকবে।</Note>}{sheet}
    </Screen>
  );
}
