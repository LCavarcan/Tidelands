import { buildingDef, type ProducerDef } from '../../content/buildings';
import { RECIPES, type RecipeDef } from '../../content/recipes';
import type { BlockReason, Report } from '../core/report';
import type { BuildingState, IslandState } from '../core/state';
import { add, entries, FULL_SPEED, STEP_SECONDS, UNIT } from '../core/units';
import { extractable, extractionSpeed } from './environment';

export const recipeOf = (def: ProducerDef): RecipeDef => RECIPES[def.recipe];
export const cycleLength = (recipe: RecipeDef) => (recipe.durationSeconds / STEP_SECONDS) * FULL_SPEED;

/** Por que o prédio não está produzindo; null quando está ou pode começar já. */
export function blockReason(island: IslandState, building: BuildingState, def: ProducerDef): BlockReason | null {
  if (building.paused) return 'paused';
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

export function stepProduction(island: IslandState, report: Report): void {
  for (const building of island.buildings) {
    const def = buildingDef(building.type);
    if (def.kind !== 'producer' || building.construction !== null) continue;
    if (!building.paused) refillInputs(island, building, def);

    const reason = blockReason(island, building, def);
    if (reason) {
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
      building.progress = 0;
    }

    building.progress += recipe.extracts ? extractionSpeed(island, recipe.extracts.stock) : FULL_SPEED;
    if (building.progress >= cycleLength(recipe)) {
      for (const [id, qty] of entries(recipe.outputs)) {
        add(building.output, id, qty * UNIT);
        add(report.produced, id, qty * UNIT);
      }
      building.progress = null;
    }
  }
}
