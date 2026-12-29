import { buildingDef } from '../../content/buildings';
import { ISLANDS } from '../../content/islands';
import { FOOD_IDS, resourceDef, type Amounts } from '../../content/resources';
import type { Report } from '../core/report';
import type { IslandState } from '../core/state';
import { add, STEP_SECONDS, UNIT } from '../core/units';

const STEPS_PER_DAY = (24 * 60) / STEP_SECONDS;
export const MEALS_PER_DAY = 2;
/** Refeições distintas que contam para a variedade. */
const MAX_VARIETY = 3;
const SATISFACTION_STEP = 5;
const GROWTH_GOAL = 7200;
const HAPPY = 600;
const UNHAPPY = 400;
/** Sempre fica gente suficiente para recomeçar. */
const MIN_POPULATION = 4;
/** Fora do jogo ninguém vai embora, e a satisfação não cai abaixo disto. */
const AWAY_FLOOR = 500;

export function housingOf(island: IslandState): number {
  return island.buildings.reduce<number>((sum, b) => {
    const def = buildingDef(b.type);
    // Uma cabana em melhoria continua habitada.
    const usable = b.construction === null || b.upgrading;
    return def.kind === 'house' && usable ? sum + def.residents[b.level - 1]! : sum;
  }, ISLANDS[island.id].baseHousing);
}

/** Lugares de onde se come: o estoque e, se faltar, direto de quem produz. */
const pantries = (island: IslandState): Amounts[] => [island.stock, ...island.buildings.map((b) => b.output)];
const foodLeft = (island: IslandState, id: (typeof FOOD_IDS)[number]) =>
  pantries(island).reduce((sum, p) => sum + (p[id] ?? 0), 0);

export const availableFoods = (island: IslandState) => FOOD_IDS.filter((id) => foodLeft(island, id) > 0);

/** Consome as refeições do passo, repartidas entre as comidas disponíveis. Devolve o que faltou. */
function eat(island: IslandState, report: Report): { wanted: number; missing: number } {
  const people = island.population;
  people.mealDebt += people.total * MEALS_PER_DAY * UNIT;
  const wanted = Math.floor(people.mealDebt / STEPS_PER_DAY);
  people.mealDebt -= wanted * STEPS_PER_DAY;

  let missing = wanted;
  const foods = availableFoods(island);
  foods.forEach((id, i) => {
    const meals = resourceDef(id).meals!;
    let need = Math.ceil(Math.ceil(missing / (foods.length - i)) / meals);
    for (const pantry of pantries(island)) {
      const taken = Math.min(need, pantry[id] ?? 0);
      if (taken === 0) continue;
      add(pantry, id, -taken);
      add(report.eaten, id, taken);
      need -= taken;
      missing = Math.max(0, missing - taken * meals);
    }
  });
  return { wanted, missing };
}

/** Por quantos segundos a comida guardada sustenta a vila; null sem moradores. */
export function foodSeconds(island: IslandState): number | null {
  const perDay = island.population.total * MEALS_PER_DAY * UNIT;
  if (perDay === 0) return null;
  const meals = FOOD_IDS.reduce((sum, id) => sum + foodLeft(island, id) * resourceDef(id).meals!, 0);
  return Math.floor((meals * STEPS_PER_DAY * STEP_SECONDS) / perDay);
}

export type Trend = 'growing' | 'full' | 'leaving' | 'waiting';

export function populationTrend(island: IslandState): Trend {
  const { total, satisfaction } = island.population;
  if (satisfaction < UNHAPPY && total > MIN_POPULATION) return 'leaving';
  if (total >= housingOf(island)) return 'full';
  return satisfaction >= HAPPY ? 'growing' : 'waiting';
}

export interface Needs {
  /** Cada parcela, em milésimos de satisfação. */
  base: number;
  food: number;
  variety: number;
  housing: number;
}

export function needsOf(island: IslandState, fedShare = availableFoods(island).length > 0 ? 1 : 0): Needs {
  const variety = Math.min(MAX_VARIETY, availableFoods(island).length);
  return {
    base: 200,
    food: Math.floor(500 * fedShare),
    variety: Math.max(0, variety - 1) * 100,
    housing: island.population.total <= housingOf(island) ? 100 : 0,
  };
}
export const NEEDS_MAX: Needs = { base: 200, food: 500, variety: 200, housing: 100 };

export function stepPopulation(island: IslandState, report: Report, away: boolean): void {
  const people = island.population;
  const { wanted, missing } = eat(island, report);
  const needs = needsOf(island, wanted === 0 ? 1 : (wanted - missing) / wanted);
  const target = needs.base + needs.food + needs.variety + needs.housing;
  const change = Math.max(-SATISFACTION_STEP, Math.min(SATISFACTION_STEP, target - people.satisfaction));
  const floor = away ? Math.min(people.satisfaction, AWAY_FLOOR) : 0;
  people.satisfaction = Math.max(floor, people.satisfaction + change);

  if (people.satisfaction >= HAPPY && people.total < housingOf(island)) {
    people.growth = Math.max(0, people.growth) + people.satisfaction - UNHAPPY - 100;
    if (people.growth >= GROWTH_GOAL) {
      people.growth -= GROWTH_GOAL;
      people.total++;
      report.residents++;
    }
  } else if (people.satisfaction < UNHAPPY && people.total > MIN_POPULATION && !away) {
    people.growth = Math.min(0, people.growth) - (UNHAPPY - people.satisfaction) - 100;
    if (people.growth <= -GROWTH_GOAL) {
      people.growth = 0;
      people.total--;
      report.residents--;
    }
  } else {
    people.growth = 0;
  }
}
