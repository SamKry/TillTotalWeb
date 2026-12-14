import catalog from './currencies.json';

export type Category = 'coins' | 'notes' | 'rolls';
export interface Row {
  key: string;
  value: number;
  coin?: number;
}
export type Currency = (typeof catalog.currencies)[number];
export const categories: Category[] = ['coins', 'notes', 'rolls'];
export function rows(c: Currency, group: Category): Row[] {
  if (group === 'rolls') return c.rolls.map((r) => ({ ...r, key: 'roll:' + r.id }));
  return c[group].map((value) => ({ value, key: (group === 'coins' ? 'coin:' : 'note:') + value }));
}

export function validate(data: typeof catalog) {
  const codes = new Set<string>();
  for (const c of data.currencies) {
    const all = categories.flatMap((g) => rows(c, g));
    if (
      !/^[A-Z]{3}$/.test(c.code) ||
      codes.has(c.code) ||
      !Number.isInteger(c.minorDigits) ||
      c.minorDigits < 0 ||
      c.minorDigits > 3 ||
      !Number.isSafeInteger(c.defaultFloat) ||
      c.defaultFloat < 0 ||
      !all.length ||
      new Set(all.map((r) => r.key)).size !== all.length ||
      all.some(
        (r) =>
          !Number.isSafeInteger(r.value) ||
          r.value <= 0 ||
          !/^\w+:[\w-]+$/.test(r.key) ||
          (r.coin !== undefined && (!c.coins.includes(r.coin) || r.value % r.coin !== 0)),
      )
    )
      throw Error('Invalid currency ' + c.code);
    codes.add(c.code);
  }
  if (data.schemaVersion !== 1 || !codes.has(data.defaultCurrency)) throw Error('Invalid catalog');
  return data;
}
export const currencies = validate(catalog).currencies;
export function currency(code = catalog.defaultCurrency) {
  const result = currencies.find((c) => c.code === code);
  if (!result) throw Error('Unknown currency');
  return result;
}
