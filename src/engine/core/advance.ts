import { stepConstruction } from '../systems/construction';
import { stepDriftwood } from '../systems/driftwood';
import { stepEnvironment } from '../systems/environment';
import { stepContracts } from '../systems/contracts';
import { stepGoals } from '../systems/goals';
import { stepMarket } from '../systems/market';
import { stepPopulation } from '../systems/population';
import { stepProduction } from '../systems/production';
import { stepHauling } from '../systems/storage';
import { emptyReport, type Report } from './report';
import type { GameState } from './state';

/**
 * Única forma de o tempo passar, com o jogo aberto ou fechado. Não altera o estado recebido.
 * `away` liga as proteções de quem está fora: ninguém vai embora e a satisfação tem piso.
 */
export function advance(previous: GameState, steps: number, away = false): { state: GameState; report: Report } {
  const state = structuredClone(previous);
  const report = emptyReport();
  for (let i = 0; i < steps; i++) {
    for (const island of state.islands) {
      stepEnvironment(island);
      stepDriftwood(island);
      stepConstruction(island, report);
      stepProduction(island, report, state.totals.produced);
      stepHauling(island);
      stepPopulation(island, report, away);
    }
    stepMarket(state, state.islands[0]!, report);
    stepContracts(state, state.islands[0]!);
    stepGoals(state, report);
    state.step++;
  }
  report.steps = steps;
  return { state, report };
}
