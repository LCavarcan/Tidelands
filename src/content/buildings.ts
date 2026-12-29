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
  /** Espaço somado à ilha, por recurso. */
  capacity: number;
  /** Unidades recolhidas por passo. */
  haulPerStep: number;
}

export type BuildingDef = ProducerDef | WarehouseDef;

// O que abre a economia (lenhador e pedreira) custa só madeira, que sempre pode ser achada na praia.
export const BUILDINGS = {
  pier: {
    kind: 'producer', name: 'Cais de Pesca', description: 'Pesca no cardume da ilha.',
    terrains: ['coast'], cost: { wood: 20 }, buildSeconds: 60,
    recipe: 'fishing', inputCycles: 0, outputCycles: 5,
  },
  lumberCamp: {
    kind: 'producer', name: 'Lenhador', description: 'Corta madeira da floresta.',
    terrains: ['forest'], cost: { wood: 15 }, buildSeconds: 60,
    recipe: 'logging', inputCycles: 0, outputCycles: 5,
  },
  quarry: {
    kind: 'producer', name: 'Pedreira', description: 'Extrai pedra para obras maiores.',
    terrains: ['rock'], cost: { wood: 25 }, buildSeconds: 120,
    recipe: 'quarrying', inputCycles: 0, outputCycles: 5,
  },
  wheatField: {
    kind: 'producer', name: 'Campo de Trigo', description: 'Cultiva o trigo que abastece o moinho.',
    terrains: ['plain'], cost: { wood: 10 }, buildSeconds: 60,
    recipe: 'wheat', inputCycles: 0, outputCycles: 5,
  },
  sawmill: {
    kind: 'producer', name: 'Serraria', description: 'Transforma madeira em tábuas.',
    terrains: ['plain', 'forest'], cost: { wood: 30, stone: 10 }, buildSeconds: 180,
    recipe: 'sawing', inputCycles: 2, outputCycles: 5,
  },
  mill: {
    kind: 'producer', name: 'Moinho', description: 'Mói trigo e entrega farinha.',
    terrains: ['plain'], cost: { wood: 30, stone: 15 }, buildSeconds: 180,
    recipe: 'flour', inputCycles: 2, outputCycles: 5,
  },
  bakery: {
    kind: 'producer', name: 'Padaria', description: 'Assa pão com farinha e lenha.',
    terrains: ['plain'], cost: { planks: 15, stone: 20 }, buildSeconds: 240,
    recipe: 'bread', inputCycles: 2, outputCycles: 5,
  },
  warehouse: {
    kind: 'warehouse', name: 'Armazém', description: 'Aumenta o estoque e recolhe a produção sozinho.',
    terrains: ['plain', 'rock'], cost: { planks: 20, stone: 20 }, buildSeconds: 300,
    capacity: 400, haulPerStep: 2,
  },
} as const satisfies Record<string, BuildingDef>;

/** Ids vão para os saves: nunca renomear nem reutilizar. */
export type BuildingTypeId = keyof typeof BUILDINGS;
export const BUILDING_TYPE_IDS = Object.keys(BUILDINGS) as BuildingTypeId[];
export const buildingDef = (type: BuildingTypeId): BuildingDef => BUILDINGS[type];
