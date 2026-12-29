import { BUILDING_TYPE_IDS, buildingDef } from '../content/buildings';
import { NATURAL_STOCKS } from '../content/nature';
import { RECIPES, type RecipeDef } from '../content/recipes';
import { RESOURCES, type Amounts, type ResourceId } from '../content/resources';
import type { BuildingState, IslandState } from '../engine/core/state';
import { entries, FULL_SPEED, STEP_SECONDS } from '../engine/core/units';
import { extractionSpeed } from '../engine/systems/environment';
import { assignWorkers } from '../engine/systems/workforce';
import { blockReason, recipeOf } from '../engine/systems/production';
import { formatCycle, formatDuration } from './format';
import { describeBlock, strings } from './strings';

const t = strings.buildings;

export const stepsToTime = (steps: number) => formatDuration(steps * STEP_SECONDS);

export const listAmounts = (amounts: Amounts) =>
  entries(amounts)
    .map(([id, qty]) => `${qty} ${qty === 1 ? RESOURCES[id].name.toLowerCase() : RESOURCES[id].counted}`)
    .join(' + ');

/** `speed` 0 (sem equipe) mostra o tempo normal. */
export const describeRecipe = (recipe: RecipeDef, speed = FULL_SPEED) => {
  const inputs = listAmounts(recipe.inputs);
  return `${inputs && `${inputs} → `}${listAmounts(recipe.outputs)}, ${t.perCycle(formatCycle((recipe.durationSeconds * FULL_SPEED) / (speed || FULL_SPEED)))}`;
};

export interface Status {
  stopped: boolean;
  text: string;
  noWorkers?: boolean;
  /** Preenchido quando o problema é um insumo. */
  missing?: ResourceId;
}

export function statusOf(island: IslandState, building: BuildingState): Status {
  if (building.construction !== null) {
    const text = building.upgrading ? strings.upgrade.working : strings.lot.building;
    return { stopped: false, text: text(stepsToTime(building.construction)) };
  }
  const def = buildingDef(building.type);
  if (def.kind === 'house') return { stopped: false, text: t.inhabited };
  if (def.kind === 'market') return { stopped: false, text: t.open };
  const crew = assignWorkers(island).get(building.id) ?? 0;
  if (def.kind === 'warehouse') {
    const reason = building.paused ? 'paused' : crew === 0 ? 'noWorkers' : null;
    if (!reason) return { stopped: false, text: t.haulersWorking };
    return { stopped: true, text: t.stoppedLine(describeBlock(reason)), noWorkers: reason === 'noWorkers' };
  }
  const reason = blockReason(island, building, def, crew);
  if (reason) {
    const missing = reason.startsWith('missing:') ? (reason.slice('missing:'.length) as ResourceId) : undefined;
    return { stopped: true, text: t.stoppedLine(describeBlock(reason)), missing, noWorkers: reason === 'noWorkers' };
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
