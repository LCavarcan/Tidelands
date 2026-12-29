import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const T0 = new Date('2027-01-10T08:00:00');
const HOUR = 3_600_000;

const tab = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** Abre a aba se ainda não estiver aberta. */
async function show(page: Page, name: 'Vila' | 'Gente' | 'Mercado' | 'Estoque' | 'Ajustes') {
  if ((await tab(page, name).getAttribute('aria-pressed')) !== 'true') await tab(page, name).click();
}

async function stock(page: Page, id: string) {
  await show(page, 'Estoque');
  return Number((await page.getByTestId(`stock-${id}`).locator('strong').innerText()).replace('.', ''));
}

async function open(page: Page, at: Date | number) {
  await page.clock.install({ time: at });
  await page.goto('./');
  await expect(tab(page, 'Vila')).toBeVisible();
}

/** Avança em saltos menores que um minuto, para o jogo não tratar como ausência. */
async function pass(page: Page, minutes: number) {
  for (let left = minutes * 60; left > 0; left -= 50) await page.clock.fastForward(Math.min(left, 50) * 1000);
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

test('constrói pela lista, espera a obra e recolhe a produção', async ({ page }) => {
  await open(page, T0);
  await show(page, 'Vila');
  await page.getByRole('button', { name: /^Floresta Livre/ }).first().click();
  await page.getByRole('button', { name: 'Construir Lenhador' }).click();
  await expect(page.getByRole('region', { name: 'Lenhador' })).toContainText('Em obra');
  expect(await stock(page, 'wood')).toBe(25);

  await pass(page, 3);
  await show(page, 'Vila');
  await page.getByRole('button', { name: /^Lenhador/ }).click();
  await page.getByRole('button', { name: 'Recolher 3' }).click();
  // 25 que sobraram, 3 recolhidas e 15 do primeiro objetivo.
  expect(await stock(page, 'wood')).toBe(43);
});

test('explica por que não dá para construir', async ({ page }) => {
  await open(page, T0);
  await show(page, 'Vila');
  await page.getByRole('button', { name: /^Planície Livre/ }).first().click();
  const bakery = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Padaria' }) });
  await expect(bakery).toContainText('Faltam recursos');
  await expect(bakery.getByRole('button')).toBeDisabled();
  await page.getByRole('button', { name: 'Construir Campo de Trigo' }).click();

  await show(page, 'Vila');
  await page.getByRole('button', { name: /^Floresta Coberto/ }).first().click();
  await expect(page.getByText('já está ocupada')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Limpar lote' })).toBeDisabled();
});

test('demolir pede confirmação e devolve parte do custo', async ({ page }) => {
  await open(page, T0);
  await show(page, 'Vila');
  await page.getByRole('button', { name: /^Cais de Pesca/ }).click();
  await page.getByRole('button', { name: 'Demolir' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('10 madeiras');
  await dialog.getByRole('button', { name: 'Demolir' }).click();
  expect(await stock(page, 'wood')).toBe(50);
});

test('o mapa responde ao toque', async ({ page }) => {
  await page.goto('./');
  const map = page.getByTestId('map');
  await expect(map).toHaveAttribute('data-ready', 'true', { timeout: 15_000 });
  const box = (await map.boundingBox())!;
  // A câmera começa em (700, 640) do mapa; o lote p4 fica em (750, 630).
  const scale = Math.max(Math.min(0.8, Math.max(box.width / 1440, (0.375 * box.height) / 1080)), Math.min(0.85, box.width / 640));
  const at = { x: box.width / 2 + 50 * scale, y: box.height / 2 - 10 * scale };
  await map.click({ position: at });
  await expect(page.getByRole('region', { name: 'Lote: Planície' })).toBeVisible();
  await page.getByRole('button', { name: 'Fechar' }).click();
  await expect(page.getByRole('region', { name: 'Lote: Planície' })).toBeHidden();

  // Arrastar não pode ser confundido com toque.
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x - 80, at.y - 40, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByRole('region')).toHaveCount(0);
});

test('continua produzindo com o app fechado', async ({ page, context }) => {
  await open(page, T0);
  await show(page, 'Vila');
  await page.getByRole('button', { name: /^Floresta Livre/ }).first().click();
  await page.getByRole('button', { name: 'Construir Lenhador' }).click();
  await expect(page.getByText('Em obra')).toBeVisible();
  await page.close();

  const later = await context.newPage();
  await open(later, T0.getTime() + 8 * HOUR);
  const summary = later.getByRole('dialog', { name: 'Enquanto você esteve fora' });
  await expect(summary).toContainText('Obras concluídas: Lenhador');
  await expect(summary).toContainText('O que ficou parado');
  await expect(summary).toContainText('Comida servida');
  await summary.getByRole('button', { name: 'Entendi' }).click();
  await expect(summary).toBeHidden();
  await show(later, 'Vila');
  await later.getByRole('button', { name: 'Recolher tudo' }).click();
  // O cais encheu, e os moradores comeram parte.
  const fish = await stock(later, 'fish');
  expect(fish).toBeGreaterThan(10);
  expect(fish).toBeLessThanOrEqual(20);
});

/** Abre uma vila adiantada, como se tivesse sido salva agora, com o relógio parado para as contas serem exatas. */
async function openTown(page: Page, change: (state: any) => void = () => {}) {
  await open(page, T0);
  const save = JSON.parse(await readFile('tests/fixtures/save-v3.json', 'utf8'));
  const now = T0.getTime() + 55_000;
  await page.clock.pauseAt(now);
  save.savedAt = now;
  save.carryMs = 0;
  change(save.state);
  await show(page, 'Ajustes');
  await page.locator('input[type=file]').setInputFiles({ name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(save)) });
  await page.getByRole('button', { name: 'Usar este save' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

test('vende, compra e entrega um pedido', async ({ page }) => {
  await openTown(page, (state) => {
    state.money = 500_000;
    state.islands[0].stock = { fish: 40_000, bread: 40_000, stone: 60_000 };
    state.trade.autoSell = {};
    state.trade.contracts = [{ id: 'c900', resource: 'bread', amount: 15, reward: 120_000, stepsLeft: 600 }];
  });
  await show(page, 'Mercado');
  await page.getByRole('button', { name: 'Entregar por 120 moedas' }).click();
  await expect(page.getByText('Querem 15 pães')).toBeHidden();
  await page.getByRole('button', { name: /^Pedra/ }).click();
  await page.getByRole('button', { name: /^Vender 10 por/ }).click();
  await page.getByRole('button', { name: /^Comprar 1 por/ }).click();
  await page.getByRole('button', { name: 'Ligar venda automática' }).click();
  await expect(page.getByText('Reserva: 50')).toBeVisible();
  expect(await stock(page, 'stone')).toBe(51);
  expect(await stock(page, 'bread')).toBe(25);
});

test('sem mercado, a aba explica como abrir um', async ({ page }) => {
  await open(page, T0);
  await show(page, 'Mercado');
  await expect(page.getByRole('region', { name: 'Mercado' })).toContainText('Construa-o em um lote de planície');
});

test('melhora um prédio, cancela e recebe tudo de volta', async ({ page }) => {
  await openTown(page, (state) => {
    state.money = 5_000_000;
    state.islands[0].stock = { fish: 90_000, wood: 90_000, planks: 90_000, rope: 50_000, stone: 90_000 };
    for (const b of state.islands[0].buildings) Object.assign(b, { construction: null, upgrading: false, level: 1 });
    state.islands[0].clearing = {};
  });
  await show(page, 'Vila');
  await page.getByRole('button', { name: /^Cabana/ }).first().click();
  await page.getByRole('button', { name: 'Melhorar para o nível 2' }).click();
  await expect(page.getByRole('region', { name: 'Cabana' })).toContainText('Em melhoria');
  await page.getByRole('button', { name: 'Cancelar melhoria' }).click();
  await expect(page.getByRole('region', { name: 'Cabana' })).toContainText('Nível 1');
  expect(await stock(page, 'planks')).toBe(90);

  await show(page, 'Vila');
  await page.getByRole('button', { name: /^Cabana/ }).first().click();
  await page.getByRole('button', { name: 'Melhorar para o nível 2' }).click();
  await pass(page, 4);
  await expect(page.getByRole('region', { name: 'Cabana' })).toContainText('Nível 2');
});

test('mostra as necessidades e dá prioridade a um prédio', async ({ page }) => {
  await open(page, T0);
  await show(page, 'Gente');
  const people = page.getByRole('region', { name: 'Moradores' });
  await expect(people).toContainText('6 moradores, com lugar para 6');
  await expect(people).toContainText('2 de 2 vagas ocupadas');
  await show(page, 'Vila');
  await page.getByRole('button', { name: /^Cais de Pesca/ }).click();
  await page.getByRole('button', { name: 'Dar prioridade' }).click();
  await expect(page.getByRole('button', { name: 'Com prioridade' })).toHaveAttribute('aria-pressed', 'true');
});

test('um save do M1 abre com a vila que tinha', async ({ page }) => {
  await open(page, T0);
  await show(page, 'Ajustes');
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/save-v1.json');
  await page.getByRole('button', { name: 'Usar este save' }).click();
  await show(page, 'Vila');
  await expect(page.getByRole('region', { name: 'Vila' })).toBeVisible();
  for (const name of [/^Moinho/, /^Padaria/, /^Armazém/]) await expect(page.getByRole('button', { name })).toBeVisible();
});

test('exporta, importa e desfaz a importação', async ({ page }) => {
  await open(page, T0);
  await show(page, 'Vila');
  await page.getByRole('button', { name: /^Pegar madeira/ }).click();
  const before = await stock(page, 'wood');
  await show(page, 'Ajustes');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar save' }).click();
  const path = await (await downloading).path();
  expect(JSON.parse(await readFile(path, 'utf8')).format).toBe('tidelands-save');

  const input = page.locator('input[type=file]');
  await input.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
  await expect(page.getByRole('alert')).toContainText('não é um save');

  await show(page, 'Vila');
  await page.getByRole('button', { name: /^Pegar madeira/ }).click();
  const advanced = await stock(page, 'wood');
  expect(advanced).toBeGreaterThan(before);

  const save = JSON.parse(await readFile(path, 'utf8'));
  save.savedAt = await page.evaluate(() => Date.now());
  await show(page, 'Ajustes');
  await input.setInputFiles({ name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(save)) });
  await page.getByRole('button', { name: 'Usar este save' }).click();
  await expect.poll(() => stock(page, 'wood')).toBe(before);
  await show(page, 'Ajustes');
  await page.getByRole('button', { name: 'Voltar ao save anterior' }).click();
  await expect.poll(() => stock(page, 'wood')).toBe(advanced);
});

test('recupera uma cópia quando o save atual está danificado', async ({ page, context }) => {
  await open(page, T0);
  await pass(page, 1);
  await page.close();
  const helper = await context.newPage();
  await helper.goto('./icon.svg');
  await editDb(helper, ['current'], { format: 'tidelands-save', version: 1, state: 'lixo' });
  await helper.close();
  const again = await context.newPage();
  await open(again, T0.getTime() + 61_000);
  // Primeiro o resumo da ausência, depois o aviso.
  await again.getByRole('button', { name: 'Entendi' }).click();
  await expect(again.getByRole('dialog')).toContainText('recuperamos uma cópia');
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
  await expect(tab(second, 'Vila')).toBeVisible();
  await expect(page.getByText('aberto em outra aba')).toBeVisible();
});
