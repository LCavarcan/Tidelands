import type { RecipeId } from './recipes';

export interface ProducerDef {
  kind: 'producer';
  name: string;
  recipe: RecipeId;
  /** Quantos ciclos de insumos e de produtos cabem no próprio prédio. */
  inputCycles: number;
  outputCycles: number;
}

export interface WarehouseDef {
  kind: 'warehouse';
  name: string;
  /** Espaço somado à ilha, por recurso. */
  capacity: number;
  /** Unidades recolhidas por passo. */
  haulPerStep: number;
}

export type BuildingDef = ProducerDef | WarehouseDef;

export const BUILDINGS = {
  pier: { kind: 'producer', name: 'Cais de Pesca', recipe: 'fishing', inputCycles: 0, outputCycles: 5 },
  lumberCamp: { kind: 'producer', name: 'Lenhador', recipe: 'logging', inputCycles: 0, outputCycles: 5 },
  wheatField: { kind: 'producer', name: 'Campo de Trigo', recipe: 'wheat', inputCycles: 0, outputCycles: 5 },
  mill: { kind: 'producer', name: 'Moinho', recipe: 'flour', inputCycles: 2, outputCycles: 5 },
  bakery: { kind: 'producer', name: 'Padaria', recipe: 'bread', inputCycles: 2, outputCycles: 5 },
  warehouse: { kind: 'warehouse', name: 'Armazém', capacity: 400, haulPerStep: 2 },
} as const satisfies Record<string, BuildingDef>;

/** Ids vão para os saves: nunca renomear nem reutilizar. */
export type BuildingTypeId = keyof typeof BUILDINGS;
export const BUILDING_TYPE_IDS = Object.keys(BUILDINGS) as BuildingTypeId[];
export const buildingDef = (type: BuildingTypeId): BuildingDef => BUILDINGS[type];
