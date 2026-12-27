import { router, useLocalSearchParams } from 'expo-router';
import { Btn, H, Input, Note, P, Pick, Screen, Stepper, T } from '@/components/ui';
import { CATEGORIES, CONDITIONS } from '@/lib/labels';
import { setDraft, setQuestions, useDraft } from '@/state/draft';

/** D2.2, writing without AI. */
export default function Write() {
  const { busy } = useLocalSearchParams<{ busy?: string }>(); const d = useDraft();
  const ok = d.title.trim().length > 1 && !!d.category && !!d.condition && d.description.trim().length > 4;
  return (
    <Screen title="নতুন পোস্ট" cta={<><Btn disabled={!ok} title="পরের ধাপ" onPress={() => { setQuestions([]); setDraft({ writtenBy: 'me' }); router.push('/post/when'); }} />{busy && <Btn kind="ghost" title="AI দিয়ে আবার চেষ্টা করুন" onPress={() => router.replace('/post/ai')} />}</>}>
      <Stepper at={2} of={3} text="ধাপ ২/৩ · বিবরণ" /><H>নিজে লিখে ফেলুন</H><P>{busy ? 'AI এখন ব্যস্ত বা ছবিটা চিনতে পারেনি। ছবি সেভ আছে, দুই লাইন লিখলেই হবে।' : 'দুই লাইন লিখলেই হবে।'}</P>
      <T v="small">জিনিসের নাম</T><Input value={d.title} onChangeText={(title) => setDraft({ title })} placeholder="যেমন: ল্যাপটপ, Dell" maxLength={50} />
      <T v="small">ক্যাটাগরি</T><Pick options={CATEGORIES} value={d.category} onChange={(category) => setDraft({ category })} />
      <T v="small">অবস্থা</T><Pick options={CONDITIONS} value={d.condition} onChange={(condition) => setDraft({ condition })} />
      <T v="small">বিবরণ</T><Input multi value={d.description} onChangeText={(description) => setDraft({ description })} placeholder="কত দিন ব্যবহার করেছেন, কোনো সমস্যা আছে কি না" maxLength={400} />
      <Note>ফোন নম্বর বা ঠিকানা লিখবেন না। বাছাইয়ের পর ফোনে বলবেন।</Note>
    </Screen>
  );
}
