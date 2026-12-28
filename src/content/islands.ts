import type { BuildingTypeId } from './buildings';

export interface IslandDef {
  name: string;
  /** Espaço por recurso sem nenhum armazém. */
  baseCapacity: number;
  startingBuildings: readonly BuildingTypeId[];
}

export const ISLANDS = {
  home: {
    name: 'Ilha inicial',
    baseCapacity: 100,
    // Vila de teste do M1. A construção pelo jogador chega no M2.
    startingBuildings: ['pier', 'lumberCamp', 'wheatField', 'mill', 'bakery', 'warehouse'],
  },
} as const satisfies Record<string, IslandDef>;

export type IslandId = keyof typeof ISLANDS;
export const ISLAND_IDS = Object.keys(ISLANDS) as IslandId[];
