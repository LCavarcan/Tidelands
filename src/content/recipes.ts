import type { NaturalStockId } from './nature';
import type { Amounts } from './resources';

export interface RecipeDef {
  inputs: Amounts;
  outputs: Amounts;
  /** Retirado da natureza ao iniciar o ciclo. */
  extracts?: { stock: NaturalStockId; amount: number };
  /** Precisa ser múltiplo da duração do passo. */
  durationSeconds: number;
}

export const RECIPES = {
  fishing: { inputs: {}, outputs: { fish: 4 }, extracts: { stock: 'shoal', amount: 4 }, durationSeconds: 120 },
  logging: { inputs: {}, outputs: { wood: 3 }, extracts: { stock: 'forest', amount: 3 }, durationSeconds: 120 },
  quarrying: { inputs: {}, outputs: { stone: 2 }, durationSeconds: 120 },
  sawing: { inputs: { wood: 2 }, outputs: { planks: 2 }, durationSeconds: 60 },
  wheat: { inputs: {}, outputs: { wheat: 4 }, durationSeconds: 120 },
  flax: { inputs: {}, outputs: { flax: 3 }, durationSeconds: 120 },
  rope: { inputs: { flax: 3 }, outputs: { rope: 2 }, durationSeconds: 120 },
  smoking: { inputs: { fish: 3, wood: 1 }, outputs: { smokedFish: 3 }, durationSeconds: 120 },
  flour: { inputs: { wheat: 4 }, outputs: { flour: 3 }, durationSeconds: 60 },
  bread: { inputs: { flour: 3, wood: 1 }, outputs: { bread: 6 }, durationSeconds: 120 },
} as const satisfies Record<string, RecipeDef>;

export type RecipeId = keyof typeof RECIPES;
