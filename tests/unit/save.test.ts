import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { advance } from '../../src/engine/core/advance';
import { newGame } from '../../src/engine/core/state';
import { createSave, migrate, parseSave, parseSaveText, SAVE_VERSION } from '../../src/persistence/format';
import { shouldRotate } from '../../src/persistence/rotation';

const save = () => createSave(advance(newGame(), 500).state, 1_800_000_000_000, 4321);

describe('formato do save', () => {
  it('ida e volta por texto preserva tudo', () => {
    expect(parseSaveText(JSON.stringify(save()))).toEqual({ ok: true, save: save() });
  });

  it.each([1, 2, 3])('save publicado na versão %i continua abrindo', (version) => {
    const result = parseSaveText(readFileSync(`tests/fixtures/save-v${version}.json`, 'utf8'));
    if (!result.ok) throw new Error(result.error);
    const { step } = result.save.state;
    expect(step).toBeGreaterThan(0);
    expect(advance(result.save.state, 100).state.step).toBe(step + 100);
  });

  it('o save do M1 mantém estoque e prédios', () => {
    const raw = JSON.parse(readFileSync('tests/fixtures/save-v1.json', 'utf8'));
    const result = parseSave(raw);
    if (!result.ok) throw new Error(result.error);
    const island = result.save.state.islands[0]!;
    expect(island.stock).toEqual(raw.state.islands[0].stock);
    expect(island.buildings.map((b) => b.type)).toEqual(raw.state.islands[0].buildings.map((b: any) => b.type));
  });

  it('distingue os tipos de problema', () => {
    const error = (raw: unknown) => {
      const r = parseSave(raw);
      return r.ok ? null : r.error;
    };
    expect(parseSaveText('{oops')).toEqual({ ok: false, error: 'not-a-save' });
    expect(error({ hello: 1 })).toBe('not-a-save');
    expect(error({ ...save(), version: SAVE_VERSION + 1 })).toBe('newer');
    expect(error({ ...save(), state: {} })).toBe('damaged');
  });

  it.each([
    ['quantidade negativa', (s: any) => (s.state.islands[0].stock.fish = -1)],
    ['quantidade fracionada', (s: any) => (s.state.islands[0].stock.fish = 1.5)],
    ['recurso desconhecido', (s: any) => (s.state.islands[0].stock.gold = 5)],
    ['prédio desconhecido', (s: any) => (s.state.islands[0].buildings[0].type = 'castle')],
    ['estoque natural ausente', (s: any) => delete s.state.islands[0].nature.shoal],
    ['ids repetidos', (s: any) => s.state.islands[0].buildings.push({ ...s.state.islands[0].buildings[0], lot: 'c1' })],
    ['dois prédios no lote', (s: any) => s.state.islands[0].buildings.push({ ...s.state.islands[0].buildings[0], id: 'x' })],
    ['lote desconhecido', (s: any) => (s.state.islands[0].buildings[0].lot = 'z9')],
  ])('recusa %s', (_name, damage) => {
    const broken = structuredClone(save());
    damage(broken);
    expect(parseSave(broken)).toEqual({ ok: false, error: 'damaged' });
  });
});

describe('migrações', () => {
  const steps = {
    1: (s: Record<string, unknown>) => ({ ...s, a: 1 }),
    2: (s: Record<string, unknown>) => ({ ...s, b: (s.a as number) + 1 }),
  };
  it('aplica em sequência a partir da versão do save', () => {
    expect(migrate({ version: 1 }, steps, 3)).toEqual({ version: 3, a: 1, b: 2 });
    expect(migrate({ version: 2, a: 5 }, steps, 3)).toEqual({ version: 3, a: 5, b: 6 });
  });
  it('falha se faltar uma etapa', () => {
    expect(() => migrate({ version: 1 }, { 2: steps[2] }, 3)).toThrow();
  });
});

it('as cópias de segurança ficam espaçadas no tempo', () => {
  const now = 1_800_000_000_000;
  expect(shouldRotate(undefined, now)).toBe(true);
  expect(shouldRotate({ savedAt: now - 15_000 }, now)).toBe(false);
  expect(shouldRotate({ savedAt: now - 600_000 }, now)).toBe(true);
  // Relógio que voltou no tempo não pode suspender as cópias.
  expect(shouldRotate({ savedAt: now + 86_400_000 }, now)).toBe(true);
});
