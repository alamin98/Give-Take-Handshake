const DIGITS = '০১২৩৪৫৬৭৮৯';
/** Any number or string with Latin digits -> Bangla digits. */
export const bn = (v: number | string) => String(v).replace(/\d/g, (d) => DIGITS[+d]);
export const en = (v: string) => v.replace(/[০-৯]/g, (d) => String(DIGITS.indexOf(d)));

const MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const DAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
export const HOUR = 3600_000;
export const DAY = 24 * HOUR;

export const dateBn = (t: number) => { const d = new Date(t); return `${bn(d.getDate())} ${MONTHS[d.getMonth()]}`; };
/** Genitive: "৪ জানুয়ারির", "৩১ ডিসেম্বরের". */
export const dateOfBn = (t: number) => { const s = dateBn(t); return /[িুা]$/.test(s) ? s + 'র' : /ই$/.test(s) ? s + 'য়ের' : /ে$/.test(s) ? s + '-র' : s + 'ের'; };
export const dayBn = (t: number) => DAYS[new Date(t).getDay()];
export const timeBn = (t: number) => {
  const d = new Date(t), h = d.getHours();
  const part = h < 4 ? 'রাত' : h < 6 ? 'ভোর' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 18 ? 'বিকেল' : h < 20 ? 'সন্ধ্যা' : 'রাত';
  return `${part} ${bn(h % 12 || 12)}${d.getMinutes() ? ':' + bn(String(d.getMinutes()).padStart(2, '0')) : ''}টা`.replace(/(:[০-৯]+)টা$/, '$1');
};
export const agoBn = (t: number, now: number) => {
  const s = Math.max(0, now - t);
  if (s < 60_000) return 'এইমাত্র';
  if (s < HOUR) return `${bn(Math.floor(s / 60_000))} মিনিট আগে`;
  if (s < DAY) return `${bn(Math.floor(s / HOUR))} ঘণ্টা আগে`;
  return `${bn(Math.floor(s / DAY))} দিন আগে`;
};
/** "কাল বিকেল ৪টায়" style moment for a time in the next days. */
export const whenBn = (t: number, now: number) => {
  const a = new Date(now), b = new Date(t);
  const diff = Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime() - new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime()) / DAY);
  return `${diff <= 0 ? 'আজ' : diff === 1 ? 'কাল' : dateBn(t)} ${timeBn(t)}`;
};
export const nextMonthStart = (now: number) => { const d = new Date(now); return new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime(); };
export const phoneBn = (p: string) => bn(p.length === 11 ? `${p.slice(0, 5)}-${p.slice(5)}` : p);
/** "Mitu-এর", "রহিমের": a Bangla ending cannot join a name written in Latin letters. */
export const ofBn = (name: string) => (/[ঀ-৿]$/.test(name) ? (/[া-ৌ]$/.test(name) ? `${name}র` : `${name}ের`) : `${name}-এর`);
