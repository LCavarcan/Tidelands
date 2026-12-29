import type { BuildingTypeId } from '../../content/buildings';
import type { Amounts, ResourceId } from '../../content/resources';

export type BlockReason = 'paused' | 'outputFull' | 'depleted' | `missing:${ResourceId}`;

/** O que aconteceu durante um avanço. Não vai para o save. */
export interface Report {
  steps: number;
  produced: Amounts;
  consumed: Amounts;
  /** Obras concluídas. */
  built: BuildingTypeId[];
  /** Passos parados, por prédio e motivo. */
  idle: Record<string, Partial<Record<BlockReason, number>>>;
}

export const emptyReport = (): Report => ({ steps: 0, produced: {}, consumed: {}, built: [], idle: {} });
