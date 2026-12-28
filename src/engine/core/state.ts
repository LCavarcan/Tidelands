import type { BuildingTypeId } from '../../content/buildings';
import { ISLANDS, type IslandId } from '../../content/islands';
import { NATURAL_STOCKS, NATURAL_STOCK_IDS, type NaturalStockId } from '../../content/nature';
import type { Amounts } from '../../content/resources';
import { UNIT } from './units';

/** Todas as quantidades do estado são milésimos inteiros. */
export interface BuildingState {
  id: string;
  type: BuildingTypeId;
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
}

export interface GameState {
  step: number;
  islands: IslandState[];
}

export function newGame(): GameState {
  const home = ISLANDS.home;
  return {
    step: 0,
    islands: [
      {
        id: 'home',
        stock: {},
        nature: Object.fromEntries(
          NATURAL_STOCK_IDS.map((id) => [id, NATURAL_STOCKS[id].capacity * UNIT]),
        ) as Record<NaturalStockId, number>,
        buildings: home.startingBuildings.map((type, i) => ({
          id: `b${i + 1}`,
          type,
          paused: false,
          progress: null,
          input: {},
          output: {},
        })),
      },
    ],
  };
}
