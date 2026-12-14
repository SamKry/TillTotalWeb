import { test, expect, Page } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { readFile, writeFile } from 'node:fs/promises';

const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
async function ready(page: Page) {
  await page.goto('./');
  await expect(page.locator('.offline')).toHaveCount(1);
}
test('reconcile screenshot, reset and restore across offline cold starts', async ({ page, context }) => {
  await ready(page);
  for (const [i, n] of [15, 22, 4, 12, 14, 20, 19].entries())
    await page.locator('.quantity input').nth(i).fill(String(n));
  await expect(page.locator('footer strong')).toHaveText('CHF 134.75');
  await page.close();
  await context.setOffline(true);
  const p = await context.newPage();
  await ready(p);
  await expect(p.locator('footer strong')).toHaveText('CHF 134.75');
  await button(p, 'Noten').click();
  await field(p, 'Anzahl 200.00').fill('10');
  await field(p, 'Anzahl 100.00').fill('8');
  await button(p, 'Münzrollen').click();
  await field(p, 'Anzahl 20.00').fill('2');
  await field(p, 'Anzahl 10.00').fill('5');
  await field(p, 'Anzahl 2.50').fill('1');
  await button(p, 'Andere').click();
  await field(p, 'Betrag 1').fill('6837,68');
  await field(p, 'Sollbetrag').fill('7863.50');
  await expect(p.locator('.difference dd')).toHaveText('+1.43');
  await p.reload();
  await expect(p.locator('.difference dd')).toHaveText('+1.43');
  await field(p, 'Kassenstock').fill('17');
  await p.locator('.slider').click();
  await button(p, 'OK').click();
  await expect(p.locator('footer strong')).toHaveText('CHF 0.00');
  await p.reload();
  await expect(field(p, 'Kassenstock')).toHaveValue('17.00');
  await expect(p.locator('.difference dd')).toHaveText('-17.00');
});
test('changing currency offline is explicit and irreversible', async ({ page, context }) => {
  await ready(page);
  await context.setOffline(true);
  const select = page.getByRole('combobox');
  await field(page, 'Anzahl 5.00').fill('2');
  await select.selectOption('EUR');
  await button(page, 'Abbrechen').click();
  await expect(select).toHaveValue('CHF');
  await expect(field(page, 'Anzahl 5.00')).toHaveValue('2');
  await select.selectOption('USD');
  await button(page, 'OK').click();
  await expect(select).toHaveValue('USD');
  await page.reload();
  await expect(select).toHaveValue('USD');
  await button(page, 'Münzrollen').click();
  await field(page, 'Anzahl 10.00 · 20 × 0.50').fill('1');
  await field(page, 'Anzahl 10.00 · 40 × 0.25').fill('2');
  await expect(page.locator('footer strong')).toHaveText('USD 30.00');
  for (const code of ['EUR', 'CHF']) {
    await select.selectOption(code);
    await button(page, 'OK').click();
    await expect(page.locator('footer strong')).toHaveText(code + ' 0.00');
  }
});
test('invalid totals offer exact choices, shortcuts and gesture controls work', async ({ page }) => {
  await ready(page);
  await field(page, 'Betrag 5.00').fill('11');
  await button(page, '10.00').click();
  await expect(field(page, 'Anzahl 5.00')).toHaveValue('2');
  await button(page, 'Aktionen 5').click();
  await button(page, '10 hinzufügen').click();
  await expect(field(page, 'Anzahl 5.00')).toHaveValue('12');
  const coin = page.locator('.face').first();
  const box = (await coin.boundingBox())!;
  await page.mouse.move(box.x + 100, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 35, box.y + 10, { steps: 5 });
  await page.mouse.up();
  await expect(field(page, 'Anzahl 5.00')).toHaveValue('13');
  await button(page, 'Andere').click();
  await button(page, 'Betrag hinzufügen').click();
  await expect(field(page, 'Betrag 4')).toBeFocused();
  await field(page, 'Betrag 4').fill('3');
  await button(page, 'Löschen 4').click();
  await expect(page.locator('footer strong')).toHaveText('CHF 0.00');
});
test('mobile navigation and responsive accessibility', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (e) => {
    if (['error', 'warning'].includes(e.type())) errors.push(e.text());
  });
  await ready(page);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    if (width === 390) {
      // Limit known contrast issues to the original palette, and also check the higher contrast theme.
      await page.emulateMedia({ colorScheme: 'light' });
      const scan = await new AxeBuilder({ page }).analyze();
      for (const issue of scan.violations) {
        expect(issue.id).toBe('color-contrast');
        for (const node of issue.nodes) {
          expect(
            await page
              .locator(node.target.join(' '))
              .evaluate((el) => el.matches('.heading, nav button, .face, .line input')),
          ).toBe(true);
        }
      }
      await page.emulateMedia({ contrast: 'more' });
    } else if (width === 1440) {
      await page.emulateMedia({ colorScheme: 'dark', contrast: 'no-preference' });
    } else continue;
    const violations = (await new AxeBuilder({ page }).analyze()).violations;
    expect(violations.map((v) => [v.id, v.nodes[0].target])).toEqual([]);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await button(page, 'Abrechnung').click();
  await field(page, 'Kassenstock').fill('100');
  await field(page, 'Kassenstock').press('Enter');
  await expect(page.locator('.difference dd')).toHaveText('-100.00');
  expect(errors).toEqual([]);
});
test('a new service worker version preserves the draft', async ({ page }) => {
  const file = 'dist/tilltotal/browser/ngsw.json';
  const original = await readFile(file, 'utf8');
  await ready(page);
  await field(page, 'Anzahl 2.00').fill('8');
  try {
    await writeFile(
      file,
      JSON.stringify({ ...JSON.parse(original), timestamp: Date.now(), appData: { testRevision: 2 } }),
    );
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await button(page, 'Aktualisieren').click({ timeout: 10000 });
    await expect(page.locator('footer strong')).toHaveText('CHF 16.00');
    await expect(button(page, 'Aktualisieren')).toHaveCount(0);
    await page.context().setOffline(true);
    await page.reload();
    await expect(page.locator('footer strong')).toHaveText('CHF 16.00');
  } finally {
    await writeFile(file, original);
  }
});
test('dismiss, settings restore, long press, and deliberate slide', async ({ page }) => {
  await ready(page);
  await button(page, 'Einstellungen').click();
  await page.getByRole('switch').uncheck();
  await button(page, 'Schliessen').click();
  await page.reload();
  await button(page, 'Einstellungen').click();
  await expect(page.getByRole('switch')).not.toBeChecked();
  await page.keyboard.press('Escape');
  const face = (await page.locator('.face').first().boundingBox())!;
  await page.mouse.move(face.x + 20, face.y + 15);
  await page.mouse.down();
  await button(page, '10 hinzufügen').waitFor();
  await page.mouse.up();
  await button(page, '10 hinzufügen').click();
  await expect(page.locator('footer strong')).toHaveText('CHF 50.00');
  await page.getByRole('combobox').selectOption('EUR');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('combobox')).toHaveValue('CHF');
  await page.locator('.slider').scrollIntoViewIfNeeded();
  const slider = (await page.locator('.slider').boundingBox())!;
  for (const progress of [0.35, 0.96]) {
    await page.mouse.move(slider.x + 25, slider.y + 20);
    await page.mouse.down();
    await page.mouse.move(slider.x + slider.width * progress, slider.y + 20, { steps: 5 });
    await page.mouse.up();
    await expect(page.locator('footer strong')).toHaveText(progress < 0.5 ? 'CHF 50.00' : 'CHF 0.00');
  }
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
test('amount entry, rapid edits and row reset stay local', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  await ready(page);
  await field(page, 'Betrag 0.05').fill('0,95');
  await expect(field(page, 'Anzahl 0.05')).toHaveValue('19');
  await button(page, 'Aktionen 0.05').click();
  await button(page, '+1').click();
  await expect(field(page, 'Anzahl 0.05')).toHaveValue('20');
  await button(page, 'Aktionen 0.05').click();
  await button(page, '−1').click();
  await field(page, 'Anzahl 5.00').pressSequentially('123456');
  await page.reload();
  await expect(page.locator('footer strong')).toHaveText(/CHF 617.280\.95/);
  await button(page, 'Aktionen 5').click();
  await button(page, 'Zurücksetzen').click();
  await page.reload();
  await expect(page.locator('footer strong')).toHaveText('CHF 0.95');
  expect(
    requests.filter((url) => !url.startsWith('http://127.0.0.1:4173/') || url.includes('123456')),
  ).toEqual([]);
});
