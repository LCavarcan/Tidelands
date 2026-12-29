export interface ResourceDef {
  name: string;
  /** Como aparece depois de um número: "4 peixes". */
  counted: string;
}

export const RESOURCES = {
  fish: { name: 'Peixe', counted: 'peixes' },
  wood: { name: 'Madeira', counted: 'madeiras' },
  stone: { name: 'Pedra', counted: 'pedras' },
  planks: { name: 'Tábua', counted: 'tábuas' },
  wheat: { name: 'Trigo', counted: 'trigos' },
  flour: { name: 'Farinha', counted: 'farinhas' },
  bread: { name: 'Pão', counted: 'pães' },
} as const satisfies Record<string, ResourceDef>;

/** Ids vão para os saves: nunca renomear nem reutilizar. */
export type ResourceId = keyof typeof RESOURCES;
export const RESOURCE_IDS = Object.keys(RESOURCES) as ResourceId[];

/** Quantidades em unidades inteiras, para leitura humana. */
export type Amounts = Partial<Record<ResourceId, number>>;
