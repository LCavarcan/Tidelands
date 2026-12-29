import { RESOURCE_IDS, resourceDef } from '../../content/resources';
import { nextRandom } from '../core/random';
import type { ContractState, GameState, IslandState } from '../core/state';
import { add, STEP_SECONDS, UNIT } from '../core/units';
import { marketOf } from './market';

const MAX_OFFERS = 3;
const EVERY_STEPS = (15 * 60) / STEP_SECONDS;
/** Longo o bastante para sobreviver a uma noite de sono. Expirar não tem multa. */
const LASTS_STEPS = (10 * 60 * 60) / STEP_SECONDS;

export function stepContracts(state: GameState, island: IslandState): void {
  const { trade } = state;
  for (const contract of trade.contracts) contract.stepsLeft--;
  trade.contracts = trade.contracts.filter((c) => c.stepsLeft > 0);

  if (!marketOf(island)) return;
  trade.contractSteps++;
  const waited = trade.contractSteps >= EVERY_STEPS || state.trade.nextContractId === 1;
  if (!waited || trade.contracts.length >= MAX_OFFERS) return;

  // Só pede o que a vila já sabe produzir, sem repetir produto.
  const options = RESOURCE_IDS.filter(
    (id) => (state.totals.produced[id] ?? 0) > 0 && !trade.contracts.some((c) => c.resource === id),
  );
  if (options.length === 0) return;
  const resource = options[Math.floor(nextRandom(state) * options.length)]!;
  const amount = 10 + 5 * Math.floor(nextRandom(state) * (2 + Math.min(6, state.totals.contracts)));
  const bonus = 1400 + Math.floor(nextRandom(state) * 500);
  trade.contracts.push({
    id: `c${trade.nextContractId++}`,
    resource,
    amount,
    reward: Math.round((resourceDef(resource).price * amount * bonus) / 1000) * UNIT,
    stepsLeft: LASTS_STEPS,
  });
  trade.contractSteps = 0;
}

export const canDeliver = (island: IslandState, contract: ContractState) =>
  (island.stock[contract.resource] ?? 0) >= contract.amount * UNIT;

export function deliver(state: GameState, island: IslandState, id: string): boolean {
  const contract = state.trade.contracts.find((c) => c.id === id);
  if (!contract || !canDeliver(island, contract)) return false;
  add(island.stock, contract.resource, -contract.amount * UNIT);
  state.money += contract.reward;
  state.totals.earned += contract.reward;
  state.totals.contracts++;
  state.trade.contracts = state.trade.contracts.filter((c) => c !== contract);
  return true;
}

export function dismiss(state: GameState, id: string): boolean {
  const before = state.trade.contracts.length;
  state.trade.contracts = state.trade.contracts.filter((c) => c.id !== id);
  return state.trade.contracts.length < before;
}
