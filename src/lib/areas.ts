import { bn } from './bn';

/** Areas where the app is open, with the middle point of each. */
export const PLACES = [
  { name: 'মিরপুর ১', lat: 23.7956, lng: 90.3537 }, { name: 'মিরপুর ২', lat: 23.805, lng: 90.3612 }, { name: 'মিরপুর ৬', lat: 23.8128, lng: 90.3612 },
  { name: 'মিরপুর ১০', lat: 23.8069, lng: 90.3687 }, { name: 'মিরপুর ১১', lat: 23.8192, lng: 90.3664 }, { name: 'মিরপুর ১২', lat: 23.8283, lng: 90.3742 },
  { name: 'পল্লবী', lat: 23.8262, lng: 90.3632 }, { name: 'কাফরুল', lat: 23.7893, lng: 90.3838 },
];
export type Place = (typeof PLACES)[number];
type Point = { lat: number; lng: number };
export const shortArea = (a: string) => a.replace(', ঢাকা', '');
export const placeOf = (a: string): Place => PLACES.find((p) => p.name === shortArea(a)) ?? PLACES[3];
export const kmBetween = (a: Point, b: Point) => { const x = (b.lng - a.lng) * Math.cos((a.lat * Math.PI) / 180), y = b.lat - a.lat; return Math.sqrt(x * x + y * y) * 111.2; };
export const kmOf = (a: string, b: string) => kmBetween(placeOf(a), placeOf(b));
export const kmBn = (km: number) => (km < 0.6 ? 'কাছেই' : `${bn(Math.round(km))} কিমি`);
export const nearest = (p: Point) => { const l = PLACES.map((x) => ({ place: x, km: kmBetween(p, x) })).sort((a, b) => a.km - b.km); return l[0]; };
/** Further than this from every area means we are not open there yet. */
export const OPEN_KM = 2.2;
