import { GOAL_IDS, goalDef, type GoalId } from '../../content/goals';
import type { Report } from '../core/report';
import type { GameState } from '../core/state';
import { add, entries, UNIT } from '../core/units';

export const currentGoal = (state: GameState): GoalId | null =>
  GOAL_IDS.find((id) => !state.goalsDone.includes(id)) ?? null;

export function goalProgress(state: GameState, id: GoalId): { value: number; target: number } {
  const { check } = goalDef(id);
  const buildings = state.islands.flatMap((i) => i.buildings).filter((b) => b.construction === null || b.upgrading);
  switch (check.kind) {
    case 'building':
      return { value: buildings.some((b) => b.type === check.type) ? 1 : 0, target: 1 };
    case 'level':
      return { value: Math.max(0, ...buildings.map((b) => b.level)), target: check.amount };
    case 'population':
      return { value: state.islands.reduce((sum, i) => sum + i.population.total, 0), target: check.amount };
    case 'produced':
      return { value: Math.floor((state.totals.produced[check.resource] ?? 0) / UNIT), target: check.amount };
    case 'earned':
      return { value: Math.floor(state.totals.earned / UNIT), target: check.amount };
    case 'contracts':
      return { value: state.totals.contracts, target: check.amount };
  }
}

export function stepGoals(state: GameState, report: Report): void {
  const id = currentGoal(state);
  if (!id) return;
  const { value, target } = goalProgress(state, id);
  if (value < target) return;
  const { coins, resources } = goalDef(id).reward;
  state.money += (coins ?? 0) * UNIT;
  for (const [resource, qty] of entries(resources ?? {})) add(state.islands[0]!.stock, resource, qty * UNIT);
  state.goalsDone.push(id);
  report.goals.push(id);
}
