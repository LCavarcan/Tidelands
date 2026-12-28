import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const T0 = new Date('2027-01-10T08:00:00');
const HOUR = 3_600_000;

const stock = async (page: Page, id: string) =>
  Number((await page.getByTestId(`stock-${id}`).locator('strong').innerText()).replace('.', ''));

async function open(page: Page, at: Date | number) {
  await page.clock.install({ time: at });
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Estoque da ilha' })).toBeVisible();
}

/** Mexe direto no banco, como faria um defeito de gravação. */
const editDb = (page: Page, slots: string[], value: unknown) =>
  page.evaluate(
    ([keys, v]) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('tidelands');
        req.onsuccess = () => {
          const tx = req.result.transaction('saves', 'readwrite');
          for (const k of keys) tx.objectStore('saves').put(v, k);
          tx.oncomplete = () => { req.result.close(); resolve(); };
          tx.onerror = () => reject(tx.error);
        };
      }),
    [slots, value] as const,
  );

test('produz com o app aberto e permite recolher à mão', async ({ page }) => {
  await open(page, T0);
  const warehouse = page.getByRole('article', { name: 'Armazém' });
  await warehouse.getByRole('button', { name: 'Pausar' }).click();
  await page.clock.runFor(125_000);
  await page.getByRole('article', { name: 'Cais de Pesca' }).getByRole('button', { name: 'Recolher 4' }).click();
  expect(await stock(page, 'fish')).toBe(4);
});

test('continua produzindo com o app fechado', async ({ page, context }) => {
  await open(page, T0);
  await page.clock.runFor(1000);
  await page.close();

  const later = await context.newPage();
  await open(later, T0.getTime() + 8 * HOUR);
  const summary = later.getByRole('dialog', { name: 'Enquanto você esteve fora' });
  await expect(summary).toContainText('Pão');
  await expect(summary).toContainText('O que ficou parado');
  await summary.getByRole('button', { name: 'Entendi' }).click();
  await expect(summary).toBeHidden();
  expect(await stock(later, 'fish')).toBe(500);
});

test('exporta, importa e desfaz a importação', async ({ page }) => {
  await open(page, T0);
  await page.clock.runFor(10 * 60_000);
  const before = await stock(page, 'fish');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar save' }).click();
  const path = await (await downloading).path();
  expect(JSON.parse(await readFile(path, 'utf8')).format).toBe('tidelands-save');

  const input = page.locator('input[type=file]');
  await input.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
  await expect(page.getByRole('alert')).toContainText('não é um save');

  await page.clock.runFor(10 * 60_000);
  const advanced = await stock(page, 'fish');
  expect(advanced).toBeGreaterThan(before);

  // Uma vila recém-criada, salva "agora", para não receber tempo offline.
  const save = JSON.parse(await readFile(path, 'utf8'));
  save.savedAt = await page.evaluate(() => Date.now());
  await input.setInputFiles({ name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(save)) });
  await page.getByRole('button', { name: 'Usar este save' }).click();
  await expect.poll(() => stock(page, 'fish')).toBe(before);
  await page.getByRole('button', { name: 'Voltar ao save anterior' }).click();
  await expect.poll(() => stock(page, 'fish')).toBe(advanced);
});

test('recupera uma cópia quando o save atual está danificado', async ({ page, context }) => {
  await open(page, T0);
  await page.clock.runFor(60_000);
  await page.close();
  const helper = await context.newPage();
  await helper.goto('./icon.svg');
  await editDb(helper, ['current'], { format: 'tidelands-save', version: 1, state: 'lixo' });
  await helper.close();
  const again = await context.newPage();
  await open(again, T0.getTime() + 61_000);
  await expect(again.getByRole('alert')).toContainText('recuperamos uma cópia');
});

test('não sobrescreve um save de versão mais nova', async ({ page, context }) => {
  await open(page, T0);
  await page.close();
  const helper = await context.newPage();
  await helper.goto('./icon.svg');
  await editDb(helper, ['current'], { format: 'tidelands-save', version: 999 });
  await helper.goto('./');
  await expect(helper.getByText('versão mais nova do jogo')).toBeVisible();
  await expect(helper.getByRole('button', { name: 'Começar uma vila nova' })).toHaveCount(0);
});

test('só uma aba joga por vez', async ({ page, context }) => {
  await open(page, T0);
  const second = await context.newPage();
  await second.goto('./');
  await second.getByRole('button', { name: 'Jogar aqui' }).click();
  await expect(second.getByRole('heading', { name: 'Estoque da ilha' })).toBeVisible();
  await expect(page.getByText('aberto em outra aba')).toBeVisible();
});
