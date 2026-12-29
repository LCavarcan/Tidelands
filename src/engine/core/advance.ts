import { stepConstruction } from '../systems/construction';
import { stepDriftwood } from '../systems/driftwood';
import { stepEnvironment } from '../systems/environment';
import { stepProduction } from '../systems/production';
import { stepHauling } from '../systems/storage';
import { emptyReport, type Report } from './report';
import type { GameState } from './state';

/** Única forma de o tempo passar, com o jogo aberto ou fechado. Não altera o estado recebido. */
export function advance(previous: GameState, steps: number): { state: GameState; report: Report } {
  const state = structuredClone(previous);
  const report = emptyReport();
  for (let i = 0; i < steps; i++) {
    for (const island of state.islands) {
      stepEnvironment(island);
      stepDriftwood(island);
      stepConstruction(island, report);
      stepProduction(island, report);
      stepHauling(island);
    }
    state.step++;
  }
  report.steps = steps;
  return { state, report };
}
