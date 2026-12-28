import { DAY, HOUR } from '@/lib/bn';
import type { ItemRequest, Notice, Post, User } from '../types';

export interface Db { v: number; meId: string | null; offset: number; users: User[]; posts: Post[]; requests: ItemRequest[]; notices: Notice[]; blocks: [string, string][]; seq: number; settings: { ai: 'auto' | 'hold' | 'busy'; id: 'approve' | 'unreadable' | 'reject' | 'pending'; offline: boolean; slow: boolean } }

export const SABINA = 'u-sabina', RAHIM = 'u-rahim', NEW = 'u-new';
/** Phone numbers are made up and never dialled by the prototype. */
export function seed(): Db {
  const t = Date.now();
  const user = (id: string, name: string, area: string, x: Partial<User> = {}): User => ({ id, name, area, idStatus: 'approved', given: 0, noShows: 0, received: [], phone: '01700000000', whatsapp: true, ...x });
  const users = [
    user(SABINA, 'সাবিনা আক্তার', 'মিরপুর ১০', { phone: '01700000011' }),
    user(RAHIM, 'রহিম উদ্দিন', 'মিরপুর ১০', { phone: '01700000022', given: 4, idStatus: 'none' }),
    user(NEW, 'তানজিলা ইসলাম', 'মিরপুর ১০', { phone: undefined, idStatus: 'none' }),
    user('u-nasrin', 'নাসরিন জাহান', 'পল্লবী', { given: 2 }), user('u-kamal', 'কামাল হোসেন', 'কাফরুল', { given: 1 }),
    user('u-farhana', 'ফারহানা রহমান', 'মিরপুর ১০', { given: 3 }), user('u-imran', 'ইমরান হোসেন', 'মিরপুর ১০'),
    user('u-mitu', 'মিতু রায়', 'কাফরুল'), user('u-sohel', 'সোহেল রানা', 'মিরপুর ১০'), user('u-shafiq', 'শফিক মিয়া', 'মিরপুর ১০'),
  ];
  const post = (id: string, donorId: string, ageH: number, x: Partial<Post>): Post => {
    const u = users.find((k) => k.id === donorId)!, createdAt = t - ageH * HOUR;
    return { id, donorId, donorName: u.name.split(' ')[0], donorGiven: u.given, title: '', category: 'other', condition: 'good', description: '', included: [], photos: [], area: `${u.area}, ঢাকা`, times: ['বিকেল', 'সন্ধ্যা'], pickupDays: 7, status: 'live', createdAt, selectOpensAt: createdAt + DAY, expiresAt: createdAt + 14 * DAY, views: 20, shares: 1, requestCount: 0, ...x };
  };
  const posts = [
    post('p-laptop', RAHIM, 30, { title: 'ল্যাপটপ · Dell', category: 'laptop', description: '১-৩ বছর ব্যবহার করা, সমস্যা নেই। চার্জার সহ। পড়াশোনা আর অনলাইন ক্লাসে কাজে লাগবে।', included: ['চার্জার', 'ল্যাপটপ ব্যাগ'], photos: ['demo:laptop1', 'demo:laptop2', 'demo:table2'], area: 'মিরপুর ১০, ঢাকা', views: 48, shares: 6 }),
    post('p-hsc', RAHIM, 6, { title: 'HSC বই ও গাইড', category: 'book', condition: 'fair', description: 'বিজ্ঞান বিভাগের মূল বই আর গাইড, ২০২৫ সিলেবাস। কয়েকটায় দাগানো আছে।', included: ['৮টি বই'], photos: ['demo:books'], area: 'মিরপুর ১০, ঢাকা' }),
    post('p-table', 'u-nasrin', 29, { title: 'পড়ার টেবিল ও চেয়ার', category: 'furniture', condition: 'fair', description: 'মেয়ে বিদেশে চলে গেছে, টেবিলটা কারো পড়ায় কাজে লাগুক। ড্রয়ার ঠিক আছে।', included: ['চেয়ার'], photos: ['demo:table1', 'demo:table2'], area: 'পল্লবী, ঢাকা' }),
    post('p-clothes', 'u-kamal', 26, { title: 'শীতের কাপড় (৫টি)', category: 'clothes', description: 'সোয়েটার আর চাদর, ধোয়া আর ইস্ত্রি করা। মাঝারি মাপ।', photos: ['demo:clothes'], area: 'কাফরুল, ঢাকা' }),
    post('p-novel', 'u-farhana', 9, { title: 'গল্পের বই (১২টি)', category: 'book', condition: 'new', description: 'কিশোর উপন্যাস আর গল্পের বই। স্কুলের পাঠাগারেও নিতে পারেন।', photos: ['demo:books'], area: 'মিরপুর ৬, ঢাকা' }),
    post('p-hp', 'u-nasrin', 50, { title: 'ল্যাপটপ · HP', category: 'laptop', condition: 'repair', description: 'চালু হয়, কিন্তু ব্যাটারি বদলাতে হবে। চার্জার দিয়ে চলে।', included: ['চার্জার'], photos: ['demo:laptop2', 'demo:laptop1'], area: 'পল্লবী, ঢাকা' }),
    post('p-desk', 'u-farhana', 70, { title: 'কাঠের ডেস্ক', category: 'furniture', description: 'ড্রয়ার সহ মজবুত ডেস্ক। দুজন লাগবে নামাতে, তিনতলা থেকে।', photos: ['demo:table2'], area: 'মিরপুর ১২, ঢাকা' }),
    post('p-blanket', 'u-kamal', 14, { title: 'কম্বল ও চাদর', category: 'other', description: 'দুটি কম্বল, একটি চাদর। পরিষ্কার আছে।', photos: ['demo:clothes'], area: 'কাফরুল, ঢাকা' }),
    post('p-old', RAHIM, 15 * 24, { title: 'পুরোনো ডেস্ক', category: 'furniture', condition: 'repair', description: 'একটা পা নড়বড়ে, মিস্ত্রি দিয়ে ঠিক করা যাবে।', photos: ['demo:table2'], status: 'expired' }),
  ];
  const req = (id: string, postId: string, userId: string, ageH: number, x: Partial<ItemRequest>): ItemRequest => ({ id, postId, userId, forRelative: false, who: 'শিক্ষার্থী', reasons: ['পড়াশোনা'], note: '', area: 'মিরপুর ১০', km: 2, receivedBefore: 0, createdAt: t - ageH * HOUR, status: 'pending', ...x });
  const requests = [
    req('r-1', 'p-laptop', 'u-imran', 28, { area: 'মিরপুর ১১', km: 2, note: 'এইচএসসি পরীক্ষার্থী, অনলাইন ক্লাস আর অ্যাসাইনমেন্টের জন্য দরকার।' }),
    req('r-2', 'p-laptop', SABINA, 26, { area: 'পল্লবী', km: 3, note: 'বিশ্ববিদ্যালয়ের প্রথম বর্ষ, ল্যাব রিপোর্ট লিখতে হয়, নিজের কম্পিউটার নেই।' }),
    req('r-3', 'p-laptop', 'u-mitu', 20, { area: 'কাফরুল', km: 4, forRelative: true, relation: 'ভাই / বোন', receivedBefore: 1, note: 'ছোট ভাইয়ের অনলাইন ক্লাসের জন্য।' }),
    req('r-4', 'p-laptop', 'u-shafiq', 12, { area: 'মিরপুর ২', km: 3, who: 'চাকরি করি', reasons: ['কাজের জন্য'], note: 'ফ্রিল্যান্সিং শিখছি, নিজের ল্যাপটপ নেই।' }),
    req('r-5', 'p-laptop', 'u-sohel', 8, { area: 'মিরপুর ১২', km: 4, who: 'চাকরি করি', reasons: ['অন্য কারণ'], note: 'একাধিক ল্যাপটপ থাকলে সবগুলো নেব।', aiFlag: 'বিক্রির জন্য হতে পারে' }),
    req('r-6', 'p-hsc', 'u-imran', 4, { area: 'মিরপুর ১১', km: 2, note: 'এ বছর পরীক্ষা, গাইড কেনা হয়নি।' }),
    req('r-7', 'p-hsc', 'u-mitu', 3, { area: 'কাফরুল', km: 4, note: 'ছোট বোন এইচএসসি দেবে।', forRelative: true, relation: 'ভাই / বোন' }),
    req('r-8', 'p-table', 'u-imran', 20, { note: 'ঘরে পড়ার টেবিল নেই।' }),
  ];
  const n = (id: string, userId: string, ageH: number, x: Partial<Notice>): Notice => ({ id, userId, icon: 'info', title: '', body: '', at: t - ageH * HOUR, read: false, ...x });
  const notices = [
    n('n-1', SABINA, 6, { icon: 'clock', title: 'ল্যাপটপ: বাছাই খুলেছে', body: 'দাতা এখন যেকোনো সময় বেছে নেবেন', href: '/item/p-laptop' }),
    n('n-2', SABINA, 80, { icon: 'check', title: 'আইডি যাচাই হয়েছে', body: 'এখন অনুরোধ পাঠাতে পারবেন', read: true }),
    n('n-3', RAHIM, 6, { icon: 'gift', title: 'ল্যাপটপ: বাছাই খুলেছে', body: '৫ জন চেয়েছেন, একজনকে বেছে নিন', href: '/choose/p-laptop' }),
    n('n-4', RAHIM, 3, { icon: 'info', title: 'HSC বই: নতুন অনুরোধ', body: '২ জন চেয়েছেন', href: '/choose/p-hsc' }),
    n('n-5', RAHIM, 26, { icon: 'clock', title: 'পুরোনো ডেস্ক: মেয়াদ শেষ', body: '১৪ দিনে কেউ চাননি, আবার চালু করতে পারেন', href: '/my-post/p-old', read: true }),
  ];
  return { v: 4, meId: null, offset: 0, users, posts, requests, notices, blocks: [], seq: 100, settings: { ai: 'auto', id: 'approve', offline: false, slow: false } };
}
