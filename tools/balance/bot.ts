import { buildingDef, MAX_LEVEL, upgradeOf, type BuildingTypeId } from '../../src/content/buildings';
import type { LotId } from '../../src/content/islands';
import { RESOURCE_IDS, type Amounts, type ResourceId } from '../../src/content/resources';
import { advance } from '../../src/engine/core/advance';
import { applyCommand, type Command } from '../../src/engine/core/commands';
import { newGame, type GameState } from '../../src/engine/core/state';
import { entries, UNIT } from '../../src/engine/core/units';
import { currentWork, isOvergrown } from '../../src/engine/systems/construction';
import { buyCost, marketOf } from '../../src/engine/systems/market';

/** Uma ordem sensata, parecida com a dos objetivos. */
export const PLAN: [BuildingTypeId, LotId][] = [
  ['lumberCamp', 'f1'], ['hut', 'p1'], ['quarry', 'r1'], ['hut', 'f2'], ['market', 'p2'], ['sawmill', 'f4'],
  ['wheatField', 'p3'], ['mill', 'p4'], ['bakery', 'p5'], ['hut', 'r3'], ['warehouse', 'r2'], ['smokehouse', 'c1'],
  ['flaxField', 'p6'], ['ropery', 'c3'], ['hut', 'f3'], ['hut', 'p7'],
];

const KEEP: Amounts = { fish: 30, bread: 30, smokedFish: 20, wood: 70, stone: 50, planks: 40, wheat: 20, flour: 15, flax: 15, rope: 20 };
const MINUTE = 6;

export interface Bot {
  sells: boolean;
  /** Minuto do dia real -> está jogando? */
  isPlaying(minute: number): boolean;
}
/** Só constrói e recolhe: descobre se o mercado faz diferença. */
export const hermit: Bot = { sells: false, isPlaying: () => true };
export const attentive: Bot = { sells: true, isPlaying: () => true };
/** 8 minutos a cada 2 horas, das 8 h às 23 h. */
export const casual: Bot = { sells: true, isPlaying: (m) => m % 1440 < 900 && m % 120 < 8 };

export interface Milestones {
  state: GameState;
  /** Minutos reais e minutos jogados até cada marca de população. */
  population: Record<number, { real: number; played: number }>;
  log: string[];
}

export function simulate(bot: Bot, hours: number, seed = 1): Milestones {
  let state = newGame(seed);
  const result: Milestones = { state, population: {}, log: [] };
  let played = 0;
  let away = 0;
  const act = (command: Command) => {
    const next = applyCommand(state, command);
    const changed = next !== state;
    state = next;
    return changed;
  };
  const island = () => state.islands[0]!;
  const units = (id: ResourceId) => Math.floor((island().stock[id] ?? 0) / UNIT);

  /** Compra o que falta para um custo, se couber no bolso. */
  const shopFor = (cost: Amounts, reserve: number) => {
    if (!marketOf(island())) return;
    for (const [id, qty] of entries(cost)) {
      const lack = qty - units(id);
      if (lack > 0 && buyCost(state, id, lack) + reserve * UNIT <= state.money) act({ type: 'buy', resource: id, units: lack });
    }
  };

  const work = () => {
    if (currentWork(island())) return;
    const next = PLAN.find(([, lot]) => !island().buildings.some((b) => b.lot === lot));
    // Alterna: melhora o que dá quando a próxima obra ainda não é possível.
    if (next) {
      const [type, lot] = next;
      if (isOvergrown(island(), lot)) {
        shopFor({ wood: 15 }, 0);
        if (act({ type: 'clearLot', lot })) return;
      } else {
        shopFor(buildingDef(type).cost, 0);
        if (act({ type: 'build', lot, building: type })) return;
      }
    }
    if (next && PLAN.indexOf(next) < 9) return;
    const order = [...island().buildings].sort((a, b) => a.level - b.level || Number(b.type === 'hut') - Number(a.type === 'hut'));
    for (const b of order) {
      if (b.level >= MAX_LEVEL) continue;
      const { cost, coins } = upgradeOf(buildingDef(b.type), b.level);
      shopFor(cost, coins);
      if (act({ type: 'upgrade', buildingId: b.id })) return;
      if (b.type === 'hut') return; // junta para a moradia antes do resto
    }
  };

  for (let minute = 0; minute < hours * 60; minute++) {
    if (bot.isPlaying(minute)) {
      if (away > 0) {
        state = advance(state, Math.min(away, 480) * MINUTE, true).state;
        away = 0;
      }
      played++;
      act({ type: 'collectAll' });
      while (act({ type: 'gatherDriftwood' }));
      for (const c of state.trade.contracts) act({ type: 'deliver', contractId: c.id });
      if (bot.sells) {
        for (const id of ['bread', 'smokedFish', 'rope'] as const) act({ type: 'setAutoSell', resource: id, keep: KEEP[id]! + 40 });
        for (const id of RESOURCE_IDS) {
          const extra = units(id) - KEEP[id]!;
          if (extra > 0) act({ type: 'sell', resource: id, units: Math.min(extra, 10) });
        }
      }
      const built = island().buildings.length;
      work();
      if (island().buildings.length > built) result.log.push(`${minute}min ${island().buildings.at(-1)!.type}`);
      state = advance(state, MINUTE).state;
    } else away++;
    for (const mark of [10, 20, 30, 40]) {
      if (!result.population[mark] && island().population.total >= mark) result.population[mark] = { real: minute, played };
    }
    if (result.population[40]) break;
  }
  result.state = state;
  return result;
}
