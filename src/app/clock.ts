import { advance } from '../engine/core/advance';
import { emptyReport, type Report } from '../engine/core/report';
import type { GameState } from '../engine/core/state';
import { STEP_MS } from '../engine/core/units';

export const OFFLINE_LIMIT_MS = 8 * 60 * 60 * 1000;
/** A partir daqui o jogador esteve fora: valem as proteções e aparece o resumo. */
export const AWAY_AFTER_MS = 60_000;

export interface Timeline {
  state: GameState;
  /** Relógio do aparelho no último avanço. */
  lastSeenAt: number;
  /** Tempo já decorrido que ainda não completou um passo. */
  carryMs: number;
}

export interface CatchUp {
  timeline: Timeline;
  report: Report;
  elapsedMs: number;
  /** Tempo perdido por passar do limite offline. */
  discardedMs: number;
}

/**
 * Leva o jogo até `now`. É o mesmo caminho com o app aberto (a cada segundo) ou fechado (de uma vez).
 *
 * Relógio atrasado conta como zero tempo; adiantado para no limite offline. Sem servidor não há
 * como impedir quem adianta o relógio repetidas vezes, e isso só afeta o próprio jogo.
 */
export function catchUp(timeline: Timeline, now: number): CatchUp {
  const elapsedMs = Math.max(0, now - timeline.lastSeenAt);
  const counted = Math.min(elapsedMs, OFFLINE_LIMIT_MS);
  const available = timeline.carryMs + counted;
  const steps = Math.floor(available / STEP_MS);
  const { state, report } =
    steps > 0 ? advance(timeline.state, steps, elapsedMs >= AWAY_AFTER_MS) : { state: timeline.state, report: emptyReport() };
  return {
    timeline: { state, lastSeenAt: now, carryMs: available - steps * STEP_MS },
    report,
    elapsedMs,
    discardedMs: elapsedMs - counted,
  };
}
