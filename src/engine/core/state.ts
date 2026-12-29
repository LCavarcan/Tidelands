import type { BuildingTypeId } from '../../content/buildings';
import type { GoalId } from '../../content/goals';
import { ISLANDS, type IslandId, type LotId } from '../../content/islands';
import { NATURAL_STOCKS, NATURAL_STOCK_IDS, type NaturalStockId } from '../../content/nature';
import { RESOURCES, RESOURCE_IDS, type Amounts, type ResourceId } from '../../content/resources';
import { toMilli, UNIT } from './units';

/** Quantidades, moedas e satisfação são milésimos inteiros. */
export interface BuildingState {
  id: string;
  type: BuildingTypeId;
  lot: LotId;
  level: number;
  /** Passos que faltam para a obra terminar; null quando não há obra. */
  construction: number | null;
  /** A obra em andamento é uma melhoria, não a construção inicial. */
  upgrading: boolean;
  paused: boolean;
  /** Recebe trabalhadores antes dos demais. */
  priority: boolean;
  /** null quando não há ciclo em andamento. */
  progress: number | null;
  /** Trabalho que sobrou do último ciclo e vale para o próximo. */
  surplus: number;
  input: Amounts;
  output: Amounts;
}

export interface PopulationState {
  total: number;
  satisfaction: number;
  /** Fração de refeição ainda não servida, em 1/144 de milésimo. */
  mealDebt: number;
  /** Positivo rumo à chegada de alguém; negativo rumo a uma partida. */
  growth: number;
}

export interface IslandState {
  id: IslandId;
  stock: Amounts;
  nature: Record<NaturalStockId, number>;
  buildings: BuildingState[];
  /** Passos que faltam para limpar cada lote já iniciado; 0 quando limpo. */
  clearing: Partial<Record<LotId, number>>;
  driftwood: { pieces: number; steps: number };
  population: PopulationState;
}

export interface ContractState {
  id: string;
  resource: ResourceId;
  /** Unidades inteiras pedidas. */
  amount: number;
  reward: number;
  stepsLeft: number;
}

export interface TradeState {
  /** Quanto a região tem de cada recurso e para onde esse estoque tende. */
  region: Record<ResourceId, { stock: number; target: number }>;
  /** Unidades a manter; o que passar disso é vendido sozinho. */
  autoSell: Amounts;
  contracts: ContractState[];
  nextContractId: number;
  /** Passos desde o último pedido. */
  contractSteps: number;
}

export interface GameState {
  step: number;
  rng: number;
  nextBuildingId: number;
  money: number;
  trade: TradeState;
  goalsDone: GoalId[];
  totals: { produced: Amounts; earned: number; contracts: number };
  islands: IslandState[];
}

export const createBuilding = (
  id: string,
  type: BuildingTypeId,
  lot: LotId,
  construction: number | null = null,
): BuildingState => ({
  id, type, lot, level: 1, construction, upgrading: false, paused: false, priority: false,
  progress: null, surplus: 0, input: {}, output: {},
});

export const START_SATISFACTION = 800;

export function newGame(seed = 1): GameState {
  const { startingBuildings, startingStock, startingPopulation, driftwood } = ISLANDS.home;
  return {
    step: 0,
    rng: seed >>> 0,
    nextBuildingId: startingBuildings.length + 1,
    money: 0,
    trade: {
      region: Object.fromEntries(
        RESOURCE_IDS.map((id) => {
          const stock = RESOURCES[id].regionalStock * UNIT;
          return [id, { stock, target: stock }];
        }),
      ) as TradeState['region'],
      autoSell: {},
      contracts: [],
      nextContractId: 1,
      contractSteps: 0,
    },
    goalsDone: [],
    totals: { produced: {}, earned: 0, contracts: 0 },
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
        population: { total: startingPopulation, satisfaction: START_SATISFACTION, mealDebt: 0, growth: 0 },
      },
    ],
  };
}
