import { buildingDef, LEVEL_SPEED } from '../../content/buildings';
import { ISLANDS } from '../../content/islands';
import type { ResourceId } from '../../content/resources';
import type { BuildingState, IslandState } from '../core/state';
import { add, entries, UNIT } from '../core/units';
import { assignWorkers, workSpeed } from './workforce';

/** Espaço por recurso, em milésimos. */
export function storageCapacity(island: IslandState): number {
  let units: number = ISLANDS[island.id].baseCapacity;
  for (const b of island.buildings) {
    const def = buildingDef(b.type);
    if (def.kind === 'warehouse' && (b.construction === null || b.upgrading)) units += (def.capacity * LEVEL_SPEED[b.level - 1]!) / 1000;
  }
  return units * UNIT;
}

function moveToStock(island: IslandState, building: BuildingState, id: ResourceId, wanted: number): number {
  const room = Math.max(0, storageCapacity(island) - (island.stock[id] ?? 0));
  const moved = Math.min(wanted, building.output[id] ?? 0, room);
  if (moved > 0) {
    add(building.output, id, -moved);
    add(island.stock, id, moved);
  }
  return moved;
}

/** Coleta manual: leva tudo que couber. Devolve quanto foi movido. */
export function collect(island: IslandState, building: BuildingState): number {
  return entries(building.output).reduce((sum, [id, qty]) => sum + moveToStock(island, building, id, qty), 0);
}

/** Carregadores atendem primeiro o prédio com mais produtos esperando. */
export function stepHauling(island: IslandState): void {
  let budget = 0;
  const workers = assignWorkers(island);
  for (const b of island.buildings) {
    const def = buildingDef(b.type);
    if (def.kind === 'warehouse') budget += def.haulPerStep * workSpeed(island, b, workers.get(b.id) ?? 0);
  }
  if (budget === 0) return;
  const waiting = island.buildings
    .flatMap((building) => entries(building.output).map(([id, qty]) => ({ building, id, qty })))
    .filter((w) => w.qty > 0)
    .sort((a, b) => b.qty - a.qty); // ordenação estável: empates seguem a ordem dos prédios
  for (const { building, id, qty } of waiting) {
    if (budget === 0) return;
    budget -= moveToStock(island, building, id, Math.min(qty, budget));
  }
}
