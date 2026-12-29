import type { BuildingTypeId } from '../../content/buildings';
import { ISLANDS, type IslandId, type LotId } from '../../content/islands';
import { NATURAL_STOCKS, NATURAL_STOCK_IDS, type NaturalStockId } from '../../content/nature';
import type { Amounts } from '../../content/resources';
import { toMilli, UNIT } from './units';

/** Todas as quantidades do estado são milésimos inteiros. */
export interface BuildingState {
  id: string;
  type: BuildingTypeId;
  lot: LotId;
  /** Passos que faltam para a obra terminar; null quando pronto. */
  construction: number | null;
  paused: boolean;
  /** null quando não há ciclo em andamento. */
  progress: number | null;
  input: Amounts;
  output: Amounts;
}

export interface IslandState {
  id: IslandId;
  stock: Amounts;
  nature: Record<NaturalStockId, number>;
  buildings: BuildingState[];
  /** Passos que faltam para limpar cada lote já iniciado; 0 quando limpo. */
  clearing: Partial<Record<LotId, number>>;
  driftwood: { pieces: number; steps: number };
}

export interface GameState {
  step: number;
  nextBuildingId: number;
  islands: IslandState[];
}

export const createBuilding = (
  id: string,
  type: BuildingTypeId,
  lot: LotId,
  construction: number | null = null,
): BuildingState => ({ id, type, lot, construction, paused: false, progress: null, input: {}, output: {} });

export function newGame(): GameState {
  const { startingBuildings, startingStock, driftwood } = ISLANDS.home;
  return {
    step: 0,
    nextBuildingId: startingBuildings.length + 1,
    islands: [
      {
        id: 'home',
        stock: toMilli(startingStock),
        nature: Object.fromEntries(
          NATURAL_STOCK_IDS.map((id) => [id, NATURAL_STOCKS[id].capacity * UNIT]),
        ) as Record<NaturalStockId, number>,
        buildings: startingBuildings.map(({ type, lot }, i) => createBuilding(`b${i + 1}`, type, lot)),
        clearing: {},
        driftwood: { pieces: driftwood.max, steps: 0 },
      },
    ],
  };
}
