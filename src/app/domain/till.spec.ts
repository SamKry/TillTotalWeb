import { expect, test } from 'vitest';
import { currency, rows, validate } from './catalog';
import catalog from './currencies.json';
import { empty, reconcile, restore } from './till';
import { parseAmount, alternatives, plain } from './money';
import { TillStore } from '../state/till-store';

test('integer parsing and alternative totals', () => {
  expect(parseAmount('0,95', 2)).toBe(95);
  expect(parseAmount('11.2', 3)).toBe(11200);
  expect(parseAmount('001', 0)).toBe(1);
  expect(parseAmount('', 2)).toBe(0);
  for (const v of ['12,', '-4', '1.234', '1,200.00', '1e12', 'Infinity', '9007199254740992'])
    expect(parseAmount(v, 2)).toBeNull();
  expect(parseAmount('2.0', 0)).toBeNull();
  expect(plain(7, 3)).toBe('0.007');
  expect(alternatives(1100, 500)).toEqual([1000, 1500]);
});
test('catalog validates IDs, precision, safety and coin references', () => {
  for (const patch of [
    { minorDigits: 4 },
    { code: 'EUR' },
    { notes: [1, 1] },
    { coins: [Number.MAX_VALUE] },
    { rolls: [{ id: 'r', coin: 3, value: 10 }] },
  ]) {
    const data = structuredClone(catalog);
    Object.assign(data.currencies[0], patch);
    expect(() => validate(data)).toThrow();
  }
  const fresh = structuredClone(catalog);
  fresh.currencies.push({ ...fresh.currencies[0], code: 'XYZ', minorDigits: 0, rolls: [] });
  expect(validate(fresh).currencies.at(-1)?.code).toBe('XYZ');
  const rolls = rows(currency('USD'), 'rolls').filter((r) => r.value === 1000);
  expect(rolls.map((r) => r.key)).toEqual(['roll:half-dollar', 'roll:quarter']);
  expect(rows({ ...currency(), coins: [500, 50] }, 'coins')[1].key).toBe('coin:50');
});
test('screenshot reconciliation survives JSON restore', () => {
  const d = empty();
  for (const [group, counts] of [
    ['coins', [15, 22, 4, 12, 14, 20, 19]],
    ['notes', [0, 10, 8, 0, 0, 0]],
    ['rolls', [0, 0, 0, 0, 2, 5, 0, 1]],
  ] as const) {
    rows(currency(), group).forEach((r, i) => (d.quantities[r.key] = counts[i]));
  }
  d.otherPayments = [683768];
  d.expected = 786350;
  expect(reconcile(restore(JSON.stringify(d)))).toEqual({
    subtotals: { coins: 13475, notes: 280000, rolls: 9250 },
    gross: 302725,
    net: 102725,
    actual: 786493,
    difference: 143,
    other: 683768,
  });
  d.expected = 786493;
  expect(reconcile(d).difference).toBe(0);
  d.expected++;
  expect(reconcile(d).difference).toBe(-1);
});
test('protect unsupported and invalid snapshots', () => {
  for (const patch of [
    { version: 2 },
    { float: -1 },
    { activeCurrency: 'XYZ' },
    { quantities: { 'note:50000': 1 } },
    { expected: '5' },
    { quantities: { 'coin:500': Number.MAX_SAFE_INTEGER } },
  ])
    expect(() => restore(JSON.stringify({ ...empty(), ...patch }))).toThrow();
});
function mock() {
  let raw: string | null = null;
  let fail = false;
  const storage = {
    read: async () => raw,
    async write(data: string) {
      if (fail) throw Error();
      raw = data;
    },
  };
  return { storage, raw: () => raw, fail: (flag: boolean) => (fail = flag) };
}
test('read errors and corrupt data cannot be overwritten by startup defaults', async () => {
  for (const read of [
    async () => '{',
    async () => {
      throw Error();
    },
  ]) {
    const db = mock();
    const s = new TillStore({ ...db.storage, read });
    await s.load();
    expect(s.status()).toBe('corrupt');
    expect(s.edit({ float: 0 })).toBe(false);
    expect(db.raw()).toBe(null);
  }
});
test('queued saves finish in order before clearing a currency', async () => {
  let release!: () => void;
  const wait = new Promise<void>((resolve) => (release = resolve));
  const order: string[] = [];
  const s = new TillStore({
    read: async () => null,
    write: async (data) => {
      const d = restore(data);
      if (d.float === 1) await wait;
      order.push(d.activeCurrency + d.float);
    },
  });
  await s.load();
  s.edit({ float: 1 });
  s.edit({ float: 2 });
  const done = s.replace(currency('EUR'));
  expect(s.currency().code).toBe('CHF');
  release();
  await done;
  expect(order).toEqual(['CHF1', 'CHF2', 'EUR0']);
  expect(s.currency().code).toBe('EUR');
});
test('retry, failed change, reset and restoring a later draft', async () => {
  const db = mock();
  const s = new TillStore(db.storage);
  await s.load();
  db.fail(true);
  s.edit({ float: 300, expected: 6 });
  s.setQuantity('coin:5', 3);
  await s.flush();
  expect(s.failed()).toBe(true);
  db.fail(false);
  await s.retry();
  const before = db.raw();
  db.fail(true);
  expect(await s.replace(currency('USD'))).toBe(false);
  expect(s.draft().quantities['coin:5']).toBe(3);
  expect(db.raw()).toBe(before);
  db.fail(false);
  await s.replace();
  expect(restore(db.raw())).toEqual({ ...empty(), float: 300 });
  await s.replace(currency('EUR'));
  await s.load();
  expect(s.draft()).toEqual(empty(currency('EUR')));
});
