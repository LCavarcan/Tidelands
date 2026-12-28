export interface NaturalStockDef {
  name: string;
  /** Unidades com o estoque cheio. */
  capacity: number;
  /** Crescimento por passo, em milionésimos do estoque atual, antes do freio por lotação. */
  growthPerMillion: number;
}

export const NATURAL_STOCKS = {
  // Pico de recuperação perto de 4 peixes/min, com o cardume pela metade.
  shoal: { name: 'Cardume', capacity: 2000, growthPerMillion: 1333 },
  // Pico de recuperação perto de 2 madeiras/min.
  forest: { name: 'Floresta', capacity: 1500, growthPerMillion: 889 },
} as const satisfies Record<string, NaturalStockDef>;

export type NaturalStockId = keyof typeof NATURAL_STOCKS;
export const NATURAL_STOCK_IDS = Object.keys(NATURAL_STOCKS) as NaturalStockId[];
