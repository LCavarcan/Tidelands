import type { BuildingTypeId } from '../../content/buildings';
import type { LotId } from '../../content/islands';
import type { ResourceId } from '../../content/resources';
import { build, cancelUpgrade, clearLot, demolish, upgrade } from '../systems/construction';
import { deliver, dismiss } from '../systems/contracts';
import { gatherDriftwood } from '../systems/driftwood';
import { buy, sell, setAutoSell } from '../systems/market';
import { collect } from '../systems/storage';
import type { GameState, IslandState } from './state';

export type Command =
  | { type: 'collect'; buildingId: string }
  | { type: 'collectAll' }
  | { type: 'setPaused'; buildingId: string; paused: boolean }
  | { type: 'build'; lot: LotId; building: BuildingTypeId }
  | { type: 'clearLot'; lot: LotId }
  | { type: 'demolish'; buildingId: string }
  | { type: 'gatherDriftwood' }
  | { type: 'upgrade'; buildingId: string }
  | { type: 'cancelUpgrade'; buildingId: string }
  | { type: 'setPriority'; buildingId: string; priority: boolean }
  | { type: 'sell' | 'buy'; resource: ResourceId; units: number }
  /** `keep` null desliga a venda automática. */
  | { type: 'setAutoSell'; resource: ResourceId; keep: number | null }
  | { type: 'deliver' | 'dismissContract'; contractId: string };

/** Devolve se algo mudou. */
function run(state: GameState, island: IslandState, command: Command): boolean {
  switch (command.type) {
    case 'collectAll':
      return island.buildings.reduce((sum, b) => sum + collect(island, b), 0) > 0;
    case 'build':
      return build(state, island, command.lot, command.building);
    case 'clearLot':
      return clearLot(island, command.lot);
    case 'gatherDriftwood':
      return gatherDriftwood(island);
    case 'sell':
      return sell(state, island, command.resource, command.units) > 0;
    case 'buy':
      return buy(state, island, command.resource, command.units);
    case 'setAutoSell':
      return setAutoSell(state, island, command.resource, command.keep);
    case 'deliver':
      return deliver(state, island, command.contractId);
    case 'dismissContract':
      return dismiss(state, command.contractId);
  }
  const building = island.buildings.find((b) => b.id === command.buildingId);
  if (!building) return false;
  switch (command.type) {
    case 'collect':
      return collect(island, building) > 0;
    case 'demolish':
      demolish(island, building);
      return true;
    case 'upgrade':
      return upgrade(state, island, building);
    case 'cancelUpgrade':
      return cancelUpgrade(state, island, building);
    case 'setPriority':
      if (building.priority === command.priority) return false;
      building.priority = command.priority;
      return true;
    case 'setPaused':
      if (building.paused === command.paused) return false;
      building.paused = command.paused;
      return true;
  }
}

/** Valida e aplica. Devolve o mesmo objeto quando o comando não tem efeito. */
export function applyCommand(previous: GameState, command: Command): GameState {
  const state = structuredClone(previous);
  return run(state, state.islands[0]!, command) ? state : previous;
}
