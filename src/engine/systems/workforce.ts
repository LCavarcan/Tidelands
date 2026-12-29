import { buildingDef, LEVEL_SPEED } from '../../content/buildings';
import type { BuildingState, IslandState } from '../core/state';
import { FULL_SPEED } from '../core/units';

export function jobsOf(building: BuildingState): number {
  const { jobs } = buildingDef(building.type);
  return jobs === 0 ? 0 : jobs + building.level - 1;
}

const isOpen = (b: BuildingState) => b.construction === null && !b.paused;

/** Distribui os moradores: prioridade primeiro, depois a ordem de construção. Pausar libera gente. */
export function assignWorkers(island: IslandState): Map<string, number> {
  let free = island.population.total;
  const result = new Map<string, number>();
  const open = island.buildings.filter(isOpen);
  for (const building of [...open.filter((b) => b.priority), ...open.filter((b) => !b.priority)]) {
    const workers = Math.min(free, jobsOf(building));
    result.set(building.id, workers);
    free -= workers;
  }
  return result;
}

/** Satisfação de 80% é o ritmo normal; vai de 40% (revolta) a 115% (todos contentes). */
export const moraleSpeed = (island: IslandState) => 400 + Math.floor((island.population.satisfaction * 3) / 4);

export function workSpeed(island: IslandState, building: BuildingState, workers: number): number {
  const jobs = jobsOf(building);
  if (jobs === 0) return FULL_SPEED;
  const level = LEVEL_SPEED[building.level - 1]!;
  return Math.floor((level * moraleSpeed(island) * workers) / (jobs * FULL_SPEED));
}
