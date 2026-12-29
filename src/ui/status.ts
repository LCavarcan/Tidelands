import { BUILDING_TYPE_IDS, buildingDef } from '../content/buildings';
import { NATURAL_STOCKS } from '../content/nature';
import { RECIPES, type RecipeDef } from '../content/recipes';
import { RESOURCES, type Amounts, type ResourceId } from '../content/resources';
import type { BuildingState, IslandState } from '../engine/core/state';
import { entries, FULL_SPEED, STEP_SECONDS } from '../engine/core/units';
import { extractionSpeed } from '../engine/systems/environment';
import { blockReason, recipeOf } from '../engine/systems/production';
import { formatDuration } from './format';
import { describeBlock, strings } from './strings';

const t = strings.buildings;

export const stepsToTime = (steps: number) => formatDuration(steps * STEP_SECONDS);

export const listAmounts = (amounts: Amounts) =>
  entries(amounts)
    .map(([id, qty]) => `${qty} ${qty === 1 ? RESOURCES[id].name.toLowerCase() : RESOURCES[id].counted}`)
    .join(' + ');

export const describeRecipe = (recipe: RecipeDef) => {
  const inputs = listAmounts(recipe.inputs);
  return `${inputs && `${inputs} → `}${listAmounts(recipe.outputs)}, ${t.perCycle(formatDuration(recipe.durationSeconds))}`;
};

export interface Status {
  stopped: boolean;
  text: string;
  /** Preenchido quando o problema é um insumo. */
  missing?: ResourceId;
}

export function statusOf(island: IslandState, building: BuildingState): Status {
  if (building.construction !== null) return { stopped: false, text: strings.lot.building(stepsToTime(building.construction)) };
  const def = buildingDef(building.type);
  if (def.kind === 'warehouse') {
    return building.paused ? { stopped: true, text: t.stoppedLine(describeBlock('paused')) } : { stopped: false, text: t.haulersWorking };
  }
  const reason = blockReason(island, building, def);
  if (reason) {
    const missing = reason.startsWith('missing:') ? (reason.slice('missing:'.length) as ResourceId) : undefined;
    return { stopped: true, text: t.stoppedLine(describeBlock(reason)), missing };
  }
  const source = recipeOf(def).extracts?.stock;
  const slowed = source && extractionSpeed(island, source) < FULL_SPEED;
  return { stopped: false, text: slowed ? t.slowed(NATURAL_STOCKS[source].name) : t.working };
}

/** Tipos de prédio que produzem o recurso. */
export const sourcesOf = (resource: ResourceId) =>
  BUILDING_TYPE_IDS.filter((id) => {
    const def = buildingDef(id);
    return def.kind === 'producer' && resource in RECIPES[def.recipe].outputs;
  });
