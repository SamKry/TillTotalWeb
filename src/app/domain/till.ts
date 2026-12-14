import { categories, currency, rows, Currency } from './catalog';
export interface Draft {
  version: 1;
  activeCurrency: string;
  keepAwake: boolean;
  quantities: Record<string, number>;
  otherPayments: number[];
  float: number;
  expected: number;
}
export function empty(c: Currency = currency(), keepAwake = true): Draft {
  return {
    version: 1,
    activeCurrency: c.code,
    keepAwake,
    quantities: {},
    otherPayments: [0, 0, 0],
    float: c.defaultFloat,
    expected: 0,
  };
}
export function reconcile(d: Draft) {
  const c = currency(d.activeCurrency);
  const subtotals = { coins: 0, notes: 0, rolls: 0 };
  for (const group of categories) {
    for (const row of rows(c, group)) subtotals[group] += row.value * (d.quantities[row.key] ?? 0);
  }
  const gross = subtotals.coins + subtotals.notes + subtotals.rolls;
  const net = gross - d.float;
  const other = d.otherPayments.reduce((a, b) => a + b, 0);
  const actual = net + other;
  const difference = actual - d.expected;
  if (![gross, net, other, actual, difference].every(Number.isSafeInteger)) throw Error('Overflow');
  return { subtotals, gross, net, other, actual, difference };
}
export function restore(raw: string | null): Draft {
  if (raw === null) return empty();
  const draft: Draft = JSON.parse(raw);
  if (
    !draft ||
    draft.version !== 1 ||
    typeof draft.activeCurrency !== 'string' ||
    typeof draft.keepAwake !== 'boolean' ||
    !Array.isArray(draft.otherPayments) ||
    !draft.quantities ||
    typeof draft.quantities !== 'object' ||
    Array.isArray(draft.quantities)
  )
    throw Error('Invalid draft');
  const c = currency(draft.activeCurrency);
  const keys = new Set(categories.flatMap((g) => rows(c, g).map((r) => r.key)));
  if (
    Object.keys(draft.quantities).some((key) => !keys.has(key)) ||
    ![draft.float, draft.expected, ...draft.otherPayments, ...Object.values(draft.quantities)].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    )
  )
    throw Error('Invalid values');
  reconcile(draft);
  return draft;
}
