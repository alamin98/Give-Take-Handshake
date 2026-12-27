type L = (m: string) => void;
let listener: L | null = null;
export const onToast = (l: L) => { listener = l; return () => { listener = null; }; };
export const toast = (m: string) => listener?.(m);
export const soon = () => toast('শীঘ্রই আসছে');
