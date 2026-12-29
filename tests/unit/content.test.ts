import { expect, test } from 'vitest';
import { BUILDINGS, type BuildingDef } from '../../src/content/buildings';
import { ISLANDS, HOME_LOTS, type LotDef } from '../../src/content/islands';
import { RECIPES, type RecipeDef } from '../../src/content/recipes';
import { STEP_SECONDS } from '../../src/engine/core/units';

// Referências entre definições já são garantidas pelos tipos; aqui ficam as regras de valor.
test.each(Object.entries(RECIPES) as [string, RecipeDef][])('receita %s é válida', (_id, recipe) => {
  expect(recipe.durationSeconds).toBeGreaterThan(0);
  expect(recipe.durationSeconds % STEP_SECONDS).toBe(0);
  const amounts = [...Object.values(recipe.inputs), ...Object.values(recipe.outputs)];
  expect(Object.keys(recipe.outputs).length).toBeGreaterThan(0);
  for (const qty of amounts) expect(Number.isInteger(qty) && qty > 0).toBe(true);
});

const lots = Object.values(HOME_LOTS) as LotDef[];

test.each(Object.entries(BUILDINGS) as [string, BuildingDef][])('prédio %s pode ser construído', (_id, def) => {
  expect(def.buildSeconds % STEP_SECONDS).toBe(0);
  expect(lots.some((lot) => def.terrains.includes(lot.terrain) && !lot.clearing)).toBe(true);
  // O custo precisa caber na ilha sem nenhum armazém.
  for (const qty of Object.values(def.cost)) expect(qty).toBeLessThanOrEqual(ISLANDS.home.baseCapacity);
});

test('os lotes não se sobrepõem no mapa', () => {
  expect(lots).toHaveLength(18);
  lots.forEach((a, i) =>
    lots.slice(i + 1).forEach((b) => expect(((a.x - b.x) / 150) ** 2 + ((a.y - b.y) / 75) ** 2).toBeGreaterThan(1)),
  );
});
