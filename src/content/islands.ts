import type { BuildingTypeId } from './buildings';
import type { Amounts } from './resources';

export const TERRAINS = {
  coast: { name: 'Costa' },
  plain: { name: 'Planície' },
  forest: { name: 'Floresta' },
  rock: { name: 'Rocha' },
} as const;
export type Terrain = keyof typeof TERRAINS;

export interface LotDef {
  terrain: Terrain;
  /** Centro do terreno no mapa da ilha. */
  x: number;
  y: number;
  /** Presente quando o lote precisa ser limpo antes de construir. */
  clearing?: { cost: Amounts; seconds: number };
}

const overgrown = { cost: { wood: 15 }, seconds: 120 };

/** O desenho da ilha em tools/art/island.mjs acompanha estas posições. */
export const HOME_LOTS = {
  c1: { terrain: 'coast', x: 440, y: 865 },
  c2: { terrain: 'coast', x: 640, y: 935 },
  c3: { terrain: 'coast', x: 845, y: 905 },
  c4: { terrain: 'coast', x: 1045, y: 800, clearing: overgrown },
  p1: { terrain: 'plain', x: 650, y: 470 },
  p2: { terrain: 'plain', x: 835, y: 485 },
  p3: { terrain: 'plain', x: 560, y: 625 },
  p4: { terrain: 'plain', x: 750, y: 630 },
  p5: { terrain: 'plain', x: 940, y: 640 },
  p6: { terrain: 'plain', x: 380, y: 675, clearing: overgrown },
  p7: { terrain: 'plain', x: 655, y: 780, clearing: overgrown },
  f1: { terrain: 'forest', x: 395, y: 370 },
  f2: { terrain: 'forest', x: 570, y: 315 },
  f3: { terrain: 'forest', x: 290, y: 520, clearing: overgrown },
  f4: { terrain: 'forest', x: 465, y: 505, clearing: overgrown },
  r1: { terrain: 'rock', x: 860, y: 320 },
  r2: { terrain: 'rock', x: 1040, y: 400 },
  r3: { terrain: 'rock', x: 1110, y: 570, clearing: overgrown },
} as const satisfies Record<string, LotDef>;

/** Ids vão para os saves: nunca renomear nem reutilizar. */
export type LotId = keyof typeof HOME_LOTS;
export const LOT_IDS = Object.keys(HOME_LOTS) as LotId[];
export const lotDef = (id: LotId): LotDef => HOME_LOTS[id];

export interface IslandDef {
  name: string;
  /** Espaço por recurso sem nenhum armazém. */
  baseCapacity: number;
  /** Moradores acomodados sem nenhuma cabana. */
  baseHousing: number;
  startingPopulation: number;
  startingStock: Amounts;
  startingBuildings: readonly { type: BuildingTypeId; lot: LotId }[];
  /** Madeira que o mar traz para a praia; garante que ninguém fique sem saída. */
  driftwood: { max: number; everySeconds: number; wood: number };
}

export const ISLANDS = {
  home: {
    name: 'Ilha inicial',
    baseCapacity: 100,
    baseHousing: 6,
    startingPopulation: 6,
    startingStock: { wood: 40, fish: 15 },
    startingBuildings: [{ type: 'pier', lot: 'c2' }],
    driftwood: { max: 3, everySeconds: 120, wood: 2 },
  },
} as const satisfies Record<string, IslandDef>;

export type IslandId = keyof typeof ISLANDS;
export const ISLAND_IDS = Object.keys(ISLANDS) as IslandId[];
