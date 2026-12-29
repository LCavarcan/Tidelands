import { buildingDef, type ProducerDef } from '../../content/buildings';
import { RECIPES, type RecipeDef } from '../../content/recipes';
import type { Amounts, ResourceId } from '../../content/resources';
import type { BlockReason, Report } from '../core/report';
import type { BuildingState, IslandState } from '../core/state';
import { add, entries, FULL_SPEED, STEP_SECONDS, UNIT } from '../core/units';
import { extractable, extractionSpeed } from './environment';
import { assignWorkers, workSpeed } from './workforce';

export const recipeOf = (def: ProducerDef): RecipeDef => RECIPES[def.recipe];
export const cycleLength = (recipe: RecipeDef) => (recipe.durationSeconds / STEP_SECONDS) * FULL_SPEED;

/** Por que o prédio não está produzindo; null quando está ou pode começar já. */
export function blockReason(
  island: IslandState,
  building: BuildingState,
  def: ProducerDef,
  workers = assignWorkers(island).get(building.id) ?? 0,
): BlockReason | null {
  if (building.paused) return 'paused';
  if (workers === 0) return 'noWorkers';
  if (building.progress !== null) return null;
  const recipe = recipeOf(def);
  for (const [id, qty] of entries(recipe.outputs)) {
    if ((building.output[id] ?? 0) + qty * UNIT > qty * def.outputCycles * UNIT) return 'outputFull';
  }
  for (const [id, qty] of entries(recipe.inputs)) {
    if ((building.input[id] ?? 0) + (island.stock[id] ?? 0) < qty * UNIT) return `missing:${id}`;
  }
  const { extracts } = recipe;
  if (extracts && extractable(island, extracts.stock) < extracts.amount * UNIT) return 'depleted';
  return null;
}

/** Velocidade real do prédio agora: equipe, nível, humor e natureza. */
export function currentSpeed(island: IslandState, building: BuildingState, def: ProducerDef, crew: number): number {
  const { extracts } = recipeOf(def);
  const pace = extracts ? extractionSpeed(island, extracts.stock) : FULL_SPEED;
  return Math.floor((workSpeed(island, building, crew) * pace) / FULL_SPEED);
}

/** Ritmo atual de quem produz e de quem usa um recurso, em milésimos por minuto. */
export function flowOf(island: IslandState, resource: ResourceId): { made: number; used: number } {
  const workers = assignWorkers(island);
  const flow = { made: 0, used: 0 };
  for (const building of island.buildings) {
    const def = buildingDef(building.type);
    if (def.kind !== 'producer') continue;
    const recipe = recipeOf(def);
    const speed = currentSpeed(island, building, def, workers.get(building.id) ?? 0);
    const perMinute = (qty = 0) => Math.floor((qty * 60 * speed) / recipe.durationSeconds);
    flow.made += perMinute(recipe.outputs[resource]);
    flow.used += perMinute(recipe.inputs[resource]);
  }
  return flow;
}

function refillInputs(island: IslandState, building: BuildingState, def: ProducerDef): void {
  for (const [id, qty] of entries(recipeOf(def).inputs)) {
    const wanted = qty * def.inputCycles * UNIT - (building.input[id] ?? 0);
    const moved = Math.min(wanted, island.stock[id] ?? 0);
    if (moved > 0) {
      add(island.stock, id, -moved);
      add(building.input, id, moved);
    }
  }
}

export function stepProduction(island: IslandState, report: Report, totals: Amounts): void {
  const workers = assignWorkers(island);
  for (const building of island.buildings) {
    const def = buildingDef(building.type);
    if (def.kind !== 'producer' || building.construction !== null) continue;
    if (!building.paused) refillInputs(island, building, def);

    const crew = workers.get(building.id) ?? 0;
    const reason = blockReason(island, building, def, crew);
    if (reason) {
      building.surplus = 0;
      const idle = (report.idle[building.id] ??= {});
      idle[reason] = (idle[reason] ?? 0) + 1;
      continue;
    }

    const recipe = recipeOf(def);
    if (building.progress === null) {
      for (const [id, qty] of entries(recipe.inputs)) {
        add(building.input, id, -qty * UNIT);
        add(report.consumed, id, qty * UNIT);
      }
      if (recipe.extracts) island.nature[recipe.extracts.stock] -= recipe.extracts.amount * UNIT;
      building.progress = building.surplus;
      building.surplus = 0;
    }

    building.progress += currentSpeed(island, building, def, crew);
    if (building.progress >= cycleLength(recipe)) {
      for (const [id, qty] of entries(recipe.outputs)) {
        add(building.output, id, qty * UNIT);
        add(report.produced, id, qty * UNIT);
        add(totals, id, qty * UNIT);
      }
      building.surplus = building.progress - cycleLength(recipe);
      building.progress = null;
    }
  }
}
