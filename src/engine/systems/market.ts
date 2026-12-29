import { buildingDef, type MarketDef } from '../../content/buildings';
import { RESOURCE_IDS, resourceDef, type ResourceId } from '../../content/resources';
import { nextRandom } from '../core/random';
import type { Report } from '../core/report';
import type { GameState, IslandState } from '../core/state';
import { add, entries, STEP_SECONDS, UNIT } from '../core/units';
import { storageCapacity } from './storage';

const STEPS_PER_DAY = (24 * 60) / STEP_SECONDS;
/** A cada passo, a região corrige 1/60 da diferença: metade em cerca de 7 minutos. */
const RECOVERY = 60;
const MIN_RATIO = 300;
const MAX_RATIO = 2000;
/** Comprar custa mais que o preço de referência; impede lucro só revendendo. */
const BUY_MARKUP = 1250;
/** O intermediário da venda automática fica com metade: vender em pessoa compensa. */
export const AUTO_SELL_CUT = 500;

export function marketOf(island: IslandState): { def: MarketDef; level: number } | null {
  for (const b of island.buildings) {
    const def = buildingDef(b.type);
    if (def.kind === 'market' && (b.construction === null || b.upgrading)) return { def, level: b.level };
  }
  return null;
}

/** Preço de referência em milésimos de moeda: sobe com a escassez e cai com a sobra. */
export function priceAt(id: ResourceId, regionalStock: number): number {
  const { price, regionalStock: usual } = resourceDef(id);
  const reference = usual * UNIT;
  const ratio = Math.floor((1000 * (2 * reference - regionalStock)) / reference);
  return price * Math.min(MAX_RATIO, Math.max(MIN_RATIO, ratio));
}

export const priceOf = (state: GameState, id: ResourceId) => priceAt(id, state.trade.region[id].stock);

/** Cada unidade vendida já encontra o preço que a anterior deixou. */
export function sellValue(state: GameState, id: ResourceId, units: number, share: number): number {
  let total = 0;
  let stock = state.trade.region[id].stock;
  for (let i = 0; i < units; i++) {
    total += Math.floor((priceAt(id, stock) * share) / 1000);
    stock += UNIT;
  }
  return total;
}

export function buyCost(state: GameState, id: ResourceId, units: number): number {
  let total = 0;
  let stock = state.trade.region[id].stock;
  for (let i = 0; i < units; i++) {
    stock -= UNIT;
    total += Math.ceil((priceAt(id, stock) * BUY_MARKUP) / 1000);
  }
  return total;
}

const wholeUnits = (island: IslandState, id: ResourceId) => Math.floor((island.stock[id] ?? 0) / UNIT);

/** Vende e devolve quanto rendeu; 0 quando não há mercado ou produto. */
export function sell(state: GameState, island: IslandState, id: ResourceId, units: number, cut = 1000): number {
  const market = marketOf(island);
  const amount = Math.min(units, wholeUnits(island, id));
  if (!market || amount <= 0) return 0;
  const value = sellValue(state, id, amount, Math.floor((market.def.sellShare[market.level - 1]! * cut) / 1000));
  add(island.stock, id, -amount * UNIT);
  state.trade.region[id].stock += amount * UNIT;
  state.money += value;
  state.totals.earned += value;
  return value;
}

export type BuyProblem = 'market' | 'scarce' | 'space' | 'money';

export function buyProblem(state: GameState, island: IslandState, id: ResourceId, units: number): BuyProblem | null {
  if (!marketOf(island)) return 'market';
  if (state.trade.region[id].stock < units * UNIT) return 'scarce';
  if ((island.stock[id] ?? 0) + units * UNIT > storageCapacity(island)) return 'space';
  return buyCost(state, id, units) > state.money ? 'money' : null;
}

export function buy(state: GameState, island: IslandState, id: ResourceId, units: number): boolean {
  if (units <= 0 || buyProblem(state, island, id, units)) return false;
  state.money -= buyCost(state, id, units);
  state.trade.region[id].stock -= units * UNIT;
  add(island.stock, id, units * UNIT);
  return true;
}

export const autoSellSlots = (island: IslandState) => {
  const market = marketOf(island);
  return market ? market.def.autoSellSlots[market.level - 1]! : 0;
};

/** `keep` null desliga. Falha quando todas as vagas de venda automática estão em uso. */
export function setAutoSell(state: GameState, island: IslandState, id: ResourceId, keep: number | null): boolean {
  const { autoSell } = state.trade;
  if (autoSell[id] === (keep ?? undefined)) return false;
  if (keep === null) {
    delete autoSell[id];
    return true;
  }
  if (autoSell[id] === undefined && Object.keys(autoSell).length >= autoSellSlots(island)) return false;
  autoSell[id] = keep;
  return true;
}

export function stepMarket(state: GameState, island: IslandState, report: Report): void {
  // Todo dia a região muda o que produz e consome, entre 70% e 130% do habitual.
  const newDay = state.step % STEPS_PER_DAY === 0;
  for (const id of RESOURCE_IDS) {
    const region = state.trade.region[id];
    if (newDay) region.target = Math.floor(resourceDef(id).regionalStock * (700 + nextRandom(state) * 600));
    region.stock += Math.trunc((region.target - region.stock) / RECOVERY);
  }

  const market = marketOf(island);
  if (!market) return;
  const pace = market.def.autoSellPerStep[market.level - 1]!;
  for (const [id, keep] of entries(state.trade.autoSell)) {
    const amount = Math.min(pace, wholeUnits(island, id) - keep);
    if (amount <= 0) continue;
    report.earned += sell(state, island, id, amount, AUTO_SELL_CUT);
    add(report.sold, id, amount * UNIT);
  }
}
