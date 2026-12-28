import { NATURAL_STOCKS, NATURAL_STOCK_IDS, type NaturalStockId } from '../../content/nature';
import type { IslandState } from '../core/state';
import { FULL_SPEED, UNIT } from '../core/units';

/** Fração inalcançável do estoque, para a natureza sempre poder se recuperar. */
const RESERVE = 0.05;
const MIN_SPEED = 250;

const capacityOf = (id: NaturalStockId) => NATURAL_STOCKS[id].capacity * UNIT;

export const extractable = (island: IslandState, id: NaturalStockId) =>
  Math.max(0, island.nature[id] - capacityOf(id) * RESERVE);

/** Abaixo da metade do estoque, extrair fica cada vez mais lento. */
export function extractionSpeed(island: IslandState, id: NaturalStockId): number {
  const speed = Math.floor((2 * FULL_SPEED * island.nature[id]) / capacityOf(id));
  return Math.min(FULL_SPEED, Math.max(MIN_SPEED, speed));
}

/** Crescimento logístico: máximo com o estoque pela metade, lento perto do vazio e do cheio. */
export function stepEnvironment(island: IslandState): void {
  for (const id of NATURAL_STOCK_IDS) {
    const capacity = capacityOf(id);
    const current = island.nature[id];
    const growth = Math.floor((current * NATURAL_STOCKS[id].growthPerMillion) / 1_000_000);
    island.nature[id] = Math.min(capacity, current + Math.floor((growth * (capacity - current)) / capacity));
  }
}
