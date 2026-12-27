import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ShareSheet } from '@/components/ShareSheet';
import { Btn, Card, Loading, Note, Num, Problem, Result, Row, T } from '@/components/ui';
import { whenBn } from '@/lib/bn';
import { Post, services } from '@/services';
import { editPost, resetDraft } from '@/state/draft';
import { useAction, useQuery } from '@/state/useQuery';

/** D5 live, D5.1 / D3.2 held, D5.2 change needed, D5.3 not published. */
export default function PostStatus() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { data: p, error, loading, retry } = useQuery(() => services.posts.get(id), [id]); const [share, setShare] = useState<Post | null>(null), { busy, act } = useAction();
  if (loading) return <Loading />;
  if (!p) return <Problem error={error} retry={retry} />;
  const home = () => router.dismissTo('/home'), mine = () => router.replace(`/my-post/${id}`);
  if (p.status === 'held') return <Result icon="clock" title="পোস্টটি আমরা একবার দেখব" text={p.reviewNote === 'banned' ? 'মনে হচ্ছে এতে এমন কিছু আছে যা দেওয়া যায় না, যেমন ওষুধ, খাবার, অস্ত্র বা দামি গয়না। AI ভুল করতে পারে, তাই শেষ সিদ্ধান্ত মানুষের।' : 'AI নিশ্চিত হতে পারেনি, তাই একজন মানুষ দেখবেন। ১-২ দিনের মধ্যে জানাব।'} cta={<><Btn title="হোমে ফিরে যান" onPress={home} /><Btn kind="ghost" title="পোস্ট বদলান" onPress={() => editPost(p)} /></>}><Card><Row icon="check" tone="ok" title="পোস্ট পেয়েছি" /><Row icon="clock" tone="info" title="একজন দেখছেন" /><Row icon="bell" tone="off" title="প্রকাশ হলে নোটিফিকেশন পাবেন" /></Card></Result>;
  if (p.status === 'needs_change') { const phone = p.reviewNote === 'phone'; return <Result icon="info" tone="warn" title="একটু বদলাতে হবে" text="নিচেরটুকু ঠিক করলেই প্রকাশ হবে। ছবি আর বাকি তথ্য আবার দিতে হবে না।" cta={<><Btn title="ঠিক করুন" onPress={() => editPost(p)} /><Btn kind="ghost" busy={busy} title="ঠিকই আছে, মানুষ দেখুক" onPress={() => act(() => services.posts.askPersonToReview(id))} /></>}><Card><Row icon={phone ? 'phone' : 'info'} tone="warn" title={phone ? 'বিবরণে ফোন নম্বর আছে' : p.reviewNote === 'money' ? 'বিবরণে টাকার কথা আছে' : 'বিবরণ আরও পরিষ্কার করুন'} sub={phone ? 'নম্বরটি মুছে দিন। বাছাইয়ের পর নিজে থেকেই দেখানো হবে।' : p.reviewNote === 'money' ? 'এখানে সব বিনামূল্যে, যাতায়াত খরচও চাওয়া যায় না।' : 'কী দিচ্ছেন আর কী অবস্থায় আছে, দুই লাইনে লিখুন।'} /></Card></Result>; }
  if (p.status === 'rejected') return <Result icon="info" tone="bad" title="পোস্টটি প্রকাশ করা গেল না" text="একজন মানুষ দেখে এই সিদ্ধান্ত নিয়েছেন।" cta={<><Btn title="অন্য কিছু দিন" onPress={() => { resetDraft(); router.replace('/post/new'); }} /><Btn kind="ghost" title="ভুল মনে হলে জানান" onPress={() => router.push('/appeal?what=post')} /></>}><Card><Row icon="info" tone="bad" title="কারণ: এই জিনিস দেওয়া যায় না" sub="ওষুধ, খাবার, অস্ত্র আর দামি গয়না নিরাপত্তার জন্য বন্ধ।" /></Card><Note>ভুল মনে হলে জানান, আরেকজন দেখবেন।</Note></Result>;
  return <Result icon="check" tone="ok" title="পোস্ট চালু হয়েছে!" text="মিরপুর আর আশপাশের মানুষ এখন জিনিসটি দেখতে পাচ্ছেন।" cta={<><Btn title="ফেসবুক গ্রুপে শেয়ার করুন" onPress={() => setShare(p)} /><Btn kind="ghost" title="আমার পোস্ট দেখুন" onPress={mine} /></>}><Card><T v="bodyStrong">এরপর কী হবে</T><Num n="১">অনুরোধ এলে নোটিফিকেশন পাবেন</Num><Num n="২">{whenBn(p.selectOpensAt, services.now())} থেকে একজনকে বেছে নিতে পারবেন</Num><Num n="৩">১৪ দিনে অনুরোধ না এলে পোস্ট বন্ধ হবে, চাইলে আবার চালু করবেন</Num></Card><ShareSheet post={share} onClose={() => setShare(null)} /></Result>;
}
