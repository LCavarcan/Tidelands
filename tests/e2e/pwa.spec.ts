import { expect, test } from '@playwright/test';

test('abre sem internet depois da primeira visita', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('./');
  await expect(page.getByRole('status')).toContainText('Pronto para jogar sem internet');

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Tidelands' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Pronto para jogar sem internet');
  const fontsLoaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.fonts.check('16px "Nunito Variable"') && document.fonts.check('16px "Baloo 2 Variable"');
  });
  expect(fontsLoaded).toBe(true);
  expect(errors).toEqual([]);
});

test('o Chromium considera o app instalável', async ({ page, context }) => {
  await page.goto('./');
  await expect(page.getByRole('status')).toContainText('Pronto');
  const cdp = await context.newCDPSession(page);
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  // O contexto do Playwright é sempre anônimo; esse é o único impedimento aceitável.
  expect(installabilityErrors.filter((e) => e.errorId !== 'in-incognito')).toEqual([]);
});

test('não há rolagem lateral', async ({ page }) => {
  await page.goto('./');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
