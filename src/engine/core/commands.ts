import type { BuildingTypeId } from '../../content/buildings';
import type { LotId } from '../../content/islands';
import { build, clearLot, demolish } from '../systems/construction';
import { gatherDriftwood } from '../systems/driftwood';
import { collect } from '../systems/storage';
import type { GameState, IslandState } from './state';

export type Command =
  | { type: 'collect'; buildingId: string }
  | { type: 'collectAll' }
  | { type: 'setPaused'; buildingId: string; paused: boolean }
  | { type: 'build'; lot: LotId; building: BuildingTypeId }
  | { type: 'clearLot'; lot: LotId }
  | { type: 'demolish'; buildingId: string }
  | { type: 'gatherDriftwood' };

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
  }
  const building = island.buildings.find((b) => b.id === command.buildingId);
  if (!building) return false;
  switch (command.type) {
    case 'collect':
      return collect(island, building) > 0;
    case 'demolish':
      demolish(island, building);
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
