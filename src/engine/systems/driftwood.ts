import { ISLANDS } from '../../content/islands';
import type { IslandState } from '../core/state';
import { add, STEP_SECONDS, UNIT } from '../core/units';
import { storageCapacity } from './storage';

export function stepDriftwood(island: IslandState): void {
  const { max, everySeconds } = ISLANDS[island.id].driftwood;
  const beach = island.driftwood;
  if (beach.pieces >= max) return;
  beach.steps++;
  if (beach.steps * STEP_SECONDS >= everySeconds) {
    beach.pieces++;
    beach.steps = 0;
  }
}

export function gatherDriftwood(island: IslandState): boolean {
  const amount = ISLANDS[island.id].driftwood.wood * UNIT;
  if (island.driftwood.pieces === 0 || (island.stock.wood ?? 0) + amount > storageCapacity(island)) return false;
  island.driftwood.pieces--;
  add(island.stock, 'wood', amount);
  return true;
}
