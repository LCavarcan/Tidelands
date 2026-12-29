import { buildingDef, MAX_LEVEL, upgradeOf, type BuildingTypeId } from '../../content/buildings';
import { lotDef, type LotId } from '../../content/islands';
import type { Amounts } from '../../content/resources';
import type { Report } from '../core/report';
import { createBuilding, type BuildingState, type GameState, type IslandState } from '../core/state';
import { add, entries, STEP_SECONDS, UNIT } from '../core/units';

export type WorkProblem = 'occupied' | 'terrain' | 'overgrown' | 'busy' | 'cost' | 'coins' | 'maxLevel';

export const buildingOn = (island: IslandState, lot: LotId) => island.buildings.find((b) => b.lot === lot);

/** Duração total da obra em andamento, em passos. */
export function workSteps(building: BuildingState): number {
  const def = buildingDef(building.type);
  return (building.upgrading ? upgradeOf(def, building.level).seconds : def.buildSeconds) / STEP_SECONDS;
}

export const isOvergrown = (island: IslandState, lot: LotId) =>
  lotDef(lot).clearing !== undefined && island.clearing[lot] !== 0;

/** Há uma só equipe de obras: escolher a ordem é parte do jogo. */
export function currentWork(island: IslandState): LotId | null {
  const site = island.buildings.find((b) => b.construction !== null);
  if (site) return site.lot;
  const clearing = Object.entries(island.clearing).find(([, steps]) => steps > 0);
  return clearing ? (clearing[0] as LotId) : null;
}

export const canAfford = (island: IslandState, cost: Amounts) =>
  entries(cost).every(([id, qty]) => (island.stock[id] ?? 0) >= qty * UNIT);

function pay(island: IslandState, cost: Amounts): void {
  for (const [id, qty] of entries(cost)) add(island.stock, id, -qty * UNIT);
}

export function buildProblem(island: IslandState, lot: LotId, type: BuildingTypeId): WorkProblem | null {
  const def = buildingDef(type);
  if (buildingOn(island, lot)) return 'occupied';
  if (!def.terrains.includes(lotDef(lot).terrain)) return 'terrain';
  if (isOvergrown(island, lot)) return 'overgrown';
  if (currentWork(island)) return 'busy';
  return canAfford(island, def.cost) ? null : 'cost';
}

export function build(state: GameState, island: IslandState, lot: LotId, type: BuildingTypeId): boolean {
  if (buildProblem(island, lot, type)) return false;
  const def = buildingDef(type);
  pay(island, def.cost);
  island.buildings.push(createBuilding(`b${state.nextBuildingId++}`, type, lot, def.buildSeconds / STEP_SECONDS));
  return true;
}

export function clearProblem(island: IslandState, lot: LotId): WorkProblem | null {
  const { clearing } = lotDef(lot);
  if (!clearing || island.clearing[lot] !== undefined) return 'occupied';
  if (currentWork(island)) return 'busy';
  return canAfford(island, clearing.cost) ? null : 'cost';
}

export function clearLot(island: IslandState, lot: LotId): boolean {
  const { clearing } = lotDef(lot);
  if (!clearing || clearProblem(island, lot)) return false;
  pay(island, clearing.cost);
  island.clearing[lot] = clearing.seconds / STEP_SECONDS;
  return true;
}

export function upgradeProblem(money: number, island: IslandState, building: BuildingState): WorkProblem | null {
  if (building.level >= MAX_LEVEL) return 'maxLevel';
  if (currentWork(island)) return 'busy';
  const { cost, coins } = upgradeOf(buildingDef(building.type), building.level);
  if (!canAfford(island, cost)) return 'cost';
  return money >= coins * UNIT ? null : 'coins';
}

export function upgrade(state: GameState, island: IslandState, building: BuildingState): boolean {
  if (upgradeProblem(state.money, island, building)) return false;
  const { cost, coins, seconds } = upgradeOf(buildingDef(building.type), building.level);
  pay(island, cost);
  state.money -= coins * UNIT;
  building.construction = seconds / STEP_SECONDS;
  building.upgrading = true;
  return true;
}

/** Desiste da melhoria, com tudo de volta. */
export function cancelUpgrade(state: GameState, island: IslandState, building: BuildingState): boolean {
  if (!building.upgrading) return false;
  const { cost, coins } = upgradeOf(buildingDef(building.type), building.level);
  for (const [id, qty] of entries(cost)) add(island.stock, id, qty * UNIT);
  state.money += coins * UNIT;
  building.construction = null;
  building.upgrading = false;
  return true;
}

/** Obra cancelada devolve tudo; prédio pronto devolve metade do custo inicial. */
export function refundOf(building: BuildingState): Amounts {
  const share = building.construction === null || building.upgrading ? 0.5 : 1;
  return Object.fromEntries(entries(buildingDef(building.type).cost).map(([id, qty]) => [id, Math.floor(qty * share)]));
}

/** O que estava guardado no prédio volta ao estoque, mesmo acima do limite, para nada sumir. */
export function demolish(island: IslandState, building: BuildingState): void {
  for (const [id, qty] of entries(refundOf(building))) add(island.stock, id, qty * UNIT);
  for (const store of [building.input, building.output]) {
    for (const [id, milli] of entries(store)) add(island.stock, id, milli);
  }
  island.buildings = island.buildings.filter((b) => b !== building);
}

export function stepConstruction(island: IslandState, report: Report): void {
  for (const building of island.buildings) {
    if (building.construction === null) continue;
    building.construction--;
    if (building.construction <= 0) {
      building.construction = null;
      if (building.upgrading) building.level++;
      building.upgrading = false;
      report.built.push(building.type);
    }
  }
  for (const lot of Object.keys(island.clearing) as LotId[]) {
    island.clearing[lot] = Math.max(0, island.clearing[lot]! - 1);
  }
}
