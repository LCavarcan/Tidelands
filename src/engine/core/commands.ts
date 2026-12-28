import { collect } from '../systems/storage';
import type { GameState } from './state';

export type Command =
  | { type: 'collect'; buildingId: string }
  | { type: 'setPaused'; buildingId: string; paused: boolean };

/** Devolve o mesmo objeto quando o comando não tem efeito. */
export function applyCommand(previous: GameState, command: Command): GameState {
  const state = structuredClone(previous);
  for (const island of state.islands) {
    const building = island.buildings.find((b) => b.id === command.buildingId);
    if (!building) continue;
    switch (command.type) {
      case 'collect':
        return collect(island, building) > 0 ? state : previous;
      case 'setPaused':
        if (building.paused === command.paused) return previous;
        building.paused = command.paused;
        return state;
    }
  }
  return previous;
}
