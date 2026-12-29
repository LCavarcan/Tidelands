import type { Terrain } from './islands';
import type { RecipeId } from './recipes';
import type { Amounts } from './resources';

interface CommonDef {
  name: string;
  description: string;
  terrains: readonly Terrain[];
  cost: Amounts;
  /** Precisa ser múltiplo da duração do passo. */
  buildSeconds: number;
  /** Trabalhadores no nível 1; cada nível pede mais um. */
  jobs: number;
  /** Moedas da primeira melhoria; a segunda custa mais (veja `upgradeOf`). */
  upgradeCoins: number;
}

export interface ProducerDef extends CommonDef {
  kind: 'producer';
  recipe: RecipeId;
  /** Quantos ciclos de insumos e de produtos cabem no próprio prédio. */
  inputCycles: number;
  outputCycles: number;
}

export interface WarehouseDef extends CommonDef {
  kind: 'warehouse';
  /** Espaço somado à ilha, por recurso, no nível 1. */
  capacity: number;
  /** Unidades recolhidas por passo no nível 1. */
  haulPerStep: number;
}

export interface HouseDef extends CommonDef {
  kind: 'house';
  /** Moradores por nível. */
  residents: readonly [number, number, number];
}

export interface MarketDef extends CommonDef {
  kind: 'market';
  /** Parte do preço que fica com a vila em cada venda, em milésimos, por nível. */
  sellShare: readonly [number, number, number];
  /** Unidades de cada recurso vendidas por passo na venda automática, por nível. */
  autoSellPerStep: readonly [number, number, number];
  /** Quantos recursos podem ter venda automática, por nível. */
  autoSellSlots: readonly [number, number, number];
}

export type BuildingDef = ProducerDef | WarehouseDef | HouseDef | MarketDef;

export const MAX_LEVEL = 3;

// O que abre a economia (lenhador e pedreira) custa só madeira, que sempre pode ser achada na praia.
export const BUILDINGS = {
  hut: {
    kind: 'house', name: 'Cabana', description: 'Moradia para novos habitantes.',
    terrains: ['plain', 'forest', 'rock'], cost: { wood: 25 }, buildSeconds: 90, jobs: 0, upgradeCoins: 80,
    residents: [4, 6, 8],
  },
  pier: {
    kind: 'producer', name: 'Cais de Pesca', description: 'Pesca no cardume da ilha.',
    terrains: ['coast'], cost: { wood: 20 }, buildSeconds: 60, jobs: 2, upgradeCoins: 120,
    recipe: 'fishing', inputCycles: 0, outputCycles: 5,
  },
  lumberCamp: {
    kind: 'producer', name: 'Lenhador', description: 'Corta madeira da floresta.',
    terrains: ['forest'], cost: { wood: 15 }, buildSeconds: 60, jobs: 2, upgradeCoins: 120,
    recipe: 'logging', inputCycles: 0, outputCycles: 5,
  },
  quarry: {
    kind: 'producer', name: 'Pedreira', description: 'Extrai pedra para obras maiores.',
    terrains: ['rock'], cost: { wood: 25 }, buildSeconds: 120, jobs: 2, upgradeCoins: 140,
    recipe: 'quarrying', inputCycles: 0, outputCycles: 5,
  },
  market: {
    kind: 'market', name: 'Mercado', description: 'Compra, vende e recebe pedidos de fora.',
    terrains: ['plain'], cost: { wood: 30, stone: 10 }, buildSeconds: 120, jobs: 0, upgradeCoins: 200,
    sellShare: [800, 880, 950], autoSellPerStep: [1, 2, 3], autoSellSlots: [1, 2, 3],
  },
  wheatField: {
    kind: 'producer', name: 'Campo de Trigo', description: 'Cultiva o trigo que abastece o moinho.',
    terrains: ['plain'], cost: { wood: 10 }, buildSeconds: 60, jobs: 2, upgradeCoins: 120,
    recipe: 'wheat', inputCycles: 0, outputCycles: 5,
  },
  sawmill: {
    kind: 'producer', name: 'Serraria', description: 'Transforma madeira em tábuas.',
    terrains: ['plain', 'forest'], cost: { wood: 30, stone: 10 }, buildSeconds: 180, jobs: 2, upgradeCoins: 160,
    recipe: 'sawing', inputCycles: 2, outputCycles: 5,
  },
  mill: {
    kind: 'producer', name: 'Moinho', description: 'Mói trigo e entrega farinha.',
    terrains: ['plain'], cost: { wood: 30, stone: 15 }, buildSeconds: 180, jobs: 1, upgradeCoins: 160,
    recipe: 'flour', inputCycles: 2, outputCycles: 5,
  },
  bakery: {
    kind: 'producer', name: 'Padaria', description: 'Assa pão com farinha e lenha.',
    terrains: ['plain'], cost: { planks: 15, stone: 20 }, buildSeconds: 240, jobs: 2, upgradeCoins: 200,
    recipe: 'bread', inputCycles: 2, outputCycles: 5,
  },
  warehouse: {
    kind: 'warehouse', name: 'Armazém', description: 'Aumenta o estoque e recolhe a produção sozinho.',
    terrains: ['plain', 'rock'], cost: { planks: 20, stone: 20 }, buildSeconds: 300, jobs: 2, upgradeCoins: 240,
    capacity: 400, haulPerStep: 2,
  },
  smokehouse: {
    kind: 'producer', name: 'Defumadouro', description: 'Defuma peixe, que alimenta o dobro.',
    terrains: ['coast'], cost: { wood: 25, stone: 15 }, buildSeconds: 180, jobs: 2, upgradeCoins: 180,
    recipe: 'smoking', inputCycles: 2, outputCycles: 5,
  },
  flaxField: {
    kind: 'producer', name: 'Campo de Linho', description: 'Cultiva a fibra que vira corda.',
    terrains: ['plain'], cost: { wood: 15 }, buildSeconds: 60, jobs: 2, upgradeCoins: 120,
    recipe: 'flax', inputCycles: 0, outputCycles: 5,
  },
  ropery: {
    kind: 'producer', name: 'Cordoaria', description: 'Trança linho em corda, usada nas maiores melhorias.',
    terrains: ['coast'], cost: { planks: 15, stone: 10 }, buildSeconds: 240, jobs: 2, upgradeCoins: 200,
    recipe: 'rope', inputCycles: 2, outputCycles: 5,
  },
} as const satisfies Record<string, BuildingDef>;

/** Ids vão para os saves: nunca renomear nem reutilizar. */
export type BuildingTypeId = keyof typeof BUILDINGS;
export const BUILDING_TYPE_IDS = Object.keys(BUILDINGS) as BuildingTypeId[];
export const buildingDef = (type: BuildingTypeId): BuildingDef => BUILDINGS[type];

/** Ritmo de trabalho por nível, em milésimos. */
export const LEVEL_SPEED = [1000, 1500, 2000] as const;

/** O que custa sair do nível dado. A segunda melhoria pede corda, que dá sentido à cordoaria. */
export function upgradeOf(def: BuildingDef, level: number): { cost: Amounts; coins: number; seconds: number } {
  const cost: Amounts = Object.fromEntries(Object.entries(def.cost).map(([id, qty]) => [id, qty * level]));
  cost.planks = (cost.planks ?? 0) + 10 * level;
  if (level === 2) cost.rope = 10;
  return { cost, coins: def.upgradeCoins * (level === 1 ? 1 : 4), seconds: def.buildSeconds * (level + 1) };
}
