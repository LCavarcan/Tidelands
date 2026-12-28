import { expect, test } from 'vitest';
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
