import { expect, test, type Page } from '@playwright/test';

const openSettings = (page: Page) => page.getByRole('button', { name: 'Ajustes' }).click();

test('abre sem internet depois da primeira visita', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('./');
  await openSettings(page);
  await expect(page.getByRole('status').filter({ hasText: 'internet' })).toContainText('Pronto para jogar sem internet');

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('map')).toHaveAttribute('data-ready', 'true', { timeout: 15_000 });
  await openSettings(page);
  await expect(page.getByRole('status').filter({ hasText: 'internet' })).toContainText('Pronto para jogar sem internet');
  const fontsLoaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.fonts.check('16px "Nunito Variable"') && document.fonts.check('16px "Baloo 2 Variable"');
  });
  expect(fontsLoaded).toBe(true);
  expect(errors).toEqual([]);
});

test('o Chromium considera o app instalável', async ({ page, context }) => {
  await page.goto('./');
  await openSettings(page);
  await expect(page.getByRole('status').filter({ hasText: 'internet' })).toContainText('Pronto');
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
