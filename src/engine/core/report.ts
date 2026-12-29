import type { BuildingTypeId } from '../../content/buildings';
import type { GoalId } from '../../content/goals';
import type { Amounts, ResourceId } from '../../content/resources';

export type BlockReason = 'paused' | 'noWorkers' | 'outputFull' | 'depleted' | `missing:${ResourceId}`;

/** O que aconteceu durante um avanço. Não vai para o save. */
export interface Report {
  steps: number;
  produced: Amounts;
  consumed: Amounts;
  eaten: Amounts;
  /** Vendas automáticas. */
  sold: Amounts;
  earned: number;
  /** Diferença no número de moradores. */
  residents: number;
  /** Obras concluídas. */
  built: BuildingTypeId[];
  goals: GoalId[];
  /** Passos parados, por prédio e motivo. */
  idle: Record<string, Partial<Record<BlockReason, number>>>;
}

export const emptyReport = (): Report => ({
  steps: 0, produced: {}, consumed: {}, eaten: {}, sold: {}, earned: 0, residents: 0, built: [], goals: [], idle: {},
});
