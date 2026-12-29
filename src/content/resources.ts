export interface ResourceDef {
  name: string;
  /** Como aparece depois de um número: "4 peixes". */
  counted: string;
  /** Moedas por unidade com o mercado em equilíbrio. */
  price: number;
  /** Unidades que a região costuma ter. Quanto menor, mais o preço reage a cada venda. */
  regionalStock: number;
  /** Refeições por unidade; ausente quando não é comida. */
  meals?: number;
}

export const RESOURCES = {
  fish: { name: 'Peixe', counted: 'peixes', price: 3, regionalStock: 100, meals: 1 },
  wood: { name: 'Madeira', counted: 'madeiras', price: 2, regionalStock: 120 },
  stone: { name: 'Pedra', counted: 'pedras', price: 4, regionalStock: 100 },
  planks: { name: 'Tábua', counted: 'tábuas', price: 5, regionalStock: 90 },
  wheat: { name: 'Trigo', counted: 'trigos', price: 2, regionalStock: 120 },
  flour: { name: 'Farinha', counted: 'farinhas', price: 4, regionalStock: 90 },
  bread: { name: 'Pão', counted: 'pães', price: 5, regionalStock: 90, meals: 1 },
  flax: { name: 'Linho', counted: 'linhos', price: 3, regionalStock: 100 },
  rope: { name: 'Corda', counted: 'cordas', price: 9, regionalStock: 60 },
  smokedFish: { name: 'Peixe defumado', counted: 'peixes defumados', price: 7, regionalStock: 60, meals: 2 },
} as const satisfies Record<string, ResourceDef>;

/** Ids vão para os saves: nunca renomear nem reutilizar. */
export type ResourceId = keyof typeof RESOURCES;
export const RESOURCE_IDS = Object.keys(RESOURCES) as ResourceId[];
export const resourceDef = (id: ResourceId): ResourceDef => RESOURCES[id];
export const FOOD_IDS = RESOURCE_IDS.filter((id) => resourceDef(id).meals !== undefined);

/** Quantidades em unidades inteiras, para leitura humana. */
export type Amounts = Partial<Record<ResourceId, number>>;
