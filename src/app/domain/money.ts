// Keep input text independent of formatted totals, especially while typing a decimal separator.
export function parseAmount(text: string, digits: number): number | null {
  if (text === '') return 0;
  if (text.length > 24 || !/^\d+(?:[.,]\d+)?$/.test(text)) return null;
  const [whole, fraction = ''] = text.split(/[.,]/);
  if (fraction.length > digits) return null;
  const n = Number(whole + fraction.padEnd(digits, '0'));
  return Number.isSafeInteger(n) ? n : null;
}
export function plain(n: number, digits: number) {
  const s = Math.abs(n)
    .toString()
    .padStart(digits + 1, '0');
  return (n < 0 ? '-' : '') + (digits ? s.slice(0, -digits) + '.' + s.slice(-digits) : s);
}
const formats = new Map<number, Intl.NumberFormat>();
export function format(n: number, digits = 2) {
  let f = formats.get(digits);
  if (!f) {
    f = new Intl.NumberFormat(undefined, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
    formats.set(digits, f);
  }
  // Intl accepts decimal strings without losing the last cent at the safe-integer limit.
  return f.format(plain(n, digits) as unknown as number);
}
export function alternatives(n: number, step: number) {
  const lower = n - (n % step);
  return [lower, lower + step].filter(Number.isSafeInteger);
}
