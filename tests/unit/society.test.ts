import { describe, expect, it } from 'vitest';
import type { BuildingTypeId } from '../../src/content/buildings';
import { LOT_IDS, type LotId } from '../../src/content/islands';
import { advance } from '../../src/engine/core/advance';
import { applyCommand } from '../../src/engine/core/commands';
import { createBuilding, newGame, type GameState } from '../../src/engine/core/state';
import { UNIT } from '../../src/engine/core/units';
import { buyCost, buyProblem, priceOf, sellValue } from '../../src/engine/systems/market';
import { housingOf } from '../../src/engine/systems/population';
import { assignWorkers, workSpeed } from '../../src/engine/systems/workforce';

const HOUR = 360;
const home = (s: GameState) => s.islands[0]!;

function town(types: BuildingTypeId[], people = 6): GameState {
  const state = newGame();
  home(state).buildings = types.map((type, i) => createBuilding(`${type}${i}`, type, LOT_IDS[i] as LotId));
  home(state).population.total = people;
  return state;
}

describe('moradores', () => {
  it('comem duas refeições por dia', () => {
    const state = town([], 6);
    home(state).stock = { fish: 100 * UNIT };
    expect(advance(state, 144).report.eaten.fish).toBe(12 * UNIT);
  });

  it('peixe defumado rende o dobro e a variedade aumenta a satisfação', () => {
    const smoked = town([], 6);
    home(smoked).stock = { smokedFish: 100 * UNIT };
    expect(advance(smoked, 144).report.eaten.smokedFish! / UNIT).toBeCloseTo(6, 0);

    const varied = town([], 6);
    home(varied).stock = { fish: 100 * UNIT, bread: 100 * UNIT, smokedFish: 100 * UNIT };
    expect(home(advance(varied, 100).state).population.satisfaction).toBe(1000);
  });

  it('com estoque vazio, comem direto do cais', () => {
    const state = town(['pier'], 6);
    home(state).stock = {};
    home(state).buildings[0]!.output = { fish: 20 * UNIT };
    const after = advance(state, 144);
    expect(after.report.eaten.fish).toBe(12 * UNIT);
    expect(home(after.state).population.satisfaction).toBe(800);
  });

  it('crescem até o limite da moradia', () => {
    const state = town(['hut'], 6);
    home(state).stock = { fish: 100_000 * UNIT };
    const later = home(advance(state, 5 * HOUR).state);
    expect(housingOf(later)).toBe(10);
    expect(later.population.total).toBe(10);
  });

  it('com fome, vão embora, mas a vila nunca esvazia', () => {
    const state = town([], 6);
    home(state).stock = {};
    expect(home(advance(state, 20 * HOUR).state).population.total).toBe(4);
  });

  it('fora do jogo ninguém parte e a satisfação tem piso', () => {
    const state = town([], 6);
    home(state).stock = {};
    const people = home(advance(state, 8 * HOUR, true).state).population;
    expect(people).toMatchObject({ total: 6, satisfaction: 500 });
  });
});

describe('trabalho', () => {
  it('prioridade recebe gente antes; pausar libera', () => {
    let state = town(['pier', 'lumberCamp', 'quarry'], 4);
    const crew = () => [...assignWorkers(home(state)).values()].length && Object.fromEntries(assignWorkers(home(state)));
    expect(crew()).toEqual({ pier0: 2, lumberCamp1: 2, quarry2: 0 });
    state = applyCommand(state, { type: 'setPriority', buildingId: 'quarry2', priority: true });
    expect(crew()).toEqual({ quarry2: 2, pier0: 2, lumberCamp1: 0 });
    state = applyCommand(state, { type: 'setPaused', buildingId: 'pier0', paused: true });
    expect(crew()).toEqual({ quarry2: 2, lumberCamp1: 2 });
  });

  it('meia equipe trabalha na metade do ritmo e sem equipe para', () => {
    const state = town(['wheatField', 'quarry', 'lumberCamp', 'sawmill'], 6);
    const field = home(state).buildings[0]!;
    expect([2, 1, 0].map((crew) => workSpeed(home(state), field, crew))).toEqual([1000, 500, 0]);
    expect(advance(state, 10).report.idle.sawmill3).toEqual({ noWorkers: 10 });
  });
});

describe('melhorias', () => {
  const ready = () => {
    const state = town(['wheatField', 'hut'], 6);
    home(state).stock = { wood: 100 * UNIT, planks: 100 * UNIT, rope: 100 * UNIT, fish: 1000 * UNIT };
    state.money = 10_000 * UNIT;
    return state;
  };

  it('sobem o nível, o ritmo e as vagas', () => {
    let state = applyCommand(ready(), { type: 'upgrade', buildingId: 'wheatField0' });
    state = advance(state, 12).state;
    expect(home(state).buildings[0]).toMatchObject({ level: 2, construction: null, upgrading: false });
    expect(assignWorkers(home(state)).get('wheatField0')).toBe(3);
    expect(advance(state, 48).report.produced.wheat! / UNIT).toBeGreaterThanOrEqual(20);
  });

  it('cancelar devolve recursos e moedas', () => {
    const before = ready();
    const started = applyCommand(before, { type: 'upgrade', buildingId: 'wheatField0' });
    expect(started.money).toBeLessThan(before.money);
    const undone = applyCommand(started, { type: 'cancelUpgrade', buildingId: 'wheatField0' });
    expect(undone.money).toBe(before.money);
    expect(home(undone).stock).toEqual(home(before).stock);
  });

  it('cabana em melhoria continua habitada', () => {
    const state = applyCommand(ready(), { type: 'upgrade', buildingId: 'hut1' });
    expect(housingOf(home(state))).toBe(10);
  });

  it('exige moedas e para no nível 3', () => {
    const poor = ready();
    poor.money = 0;
    expect(applyCommand(poor, { type: 'upgrade', buildingId: 'hut1' })).toBe(poor);
    const top = ready();
    home(top).buildings[1]!.level = 3;
    expect(applyCommand(top, { type: 'upgrade', buildingId: 'hut1' })).toBe(top);
  });
});

describe('mercado', () => {
  const trading = () => {
    const state = town(['market', 'warehouse'], 6);
    home(state).stock = { bread: 200 * UNIT, fish: 100 * UNIT };
    state.money = 1000 * UNIT;
    return state;
  };

  it('sem mercado não há comércio', () => {
    const state = town([], 6);
    expect(applyCommand(state, { type: 'sell', resource: 'wood', units: 10 })).toBe(state);
    expect(buyProblem(state, home(state), 'wood', 1)).toBe('market');
  });

  it('vender derruba o preço, que depois se recupera', () => {
    const before = trading();
    const sold = applyCommand(before, { type: 'sell', resource: 'bread', units: 50 });
    expect(sold.money - before.money).toBe(sellValue(before, 'bread', 50, 800));
    expect(priceOf(sold, 'bread')).toBeLessThan(priceOf(before, 'bread') * 0.6);
    expect(priceOf(advance(sold, 143).state, 'bread')).toBeGreaterThan(priceOf(sold, 'bread'));
  });

  it('comprar e revender na hora sempre dá prejuízo, mesmo no mercado nível 3', () => {
    for (const units of [1, 10, 60]) {
      const state = trading();
      home(state).buildings[0]!.level = 3;
      const bought = applyCommand(state, { type: 'buy', resource: 'rope', units: Math.min(units, 50) });
      const back = applyCommand(bought, { type: 'sell', resource: 'rope', units: 50 });
      expect(back.money).toBeLessThan(state.money);
    }
  });

  it('não vende o que a região não tem, nem fiado', () => {
    const state = trading();
    expect(buyProblem(state, home(state), 'rope', 61)).toBe('scarce');
    state.money = buyCost(state, 'rope', 5) - 1;
    expect(buyProblem(state, home(state), 'rope', 5)).toBe('money');
  });

  it('venda automática respeita a reserva e o número de vagas', () => {
    const state = applyCommand(trading(), { type: 'setAutoSell', resource: 'bread', keep: 150 });
    expect(applyCommand(state, { type: 'setAutoSell', resource: 'fish', keep: 0 })).toBe(state);
    const later = advance(state, 200);
    expect(home(later.state).stock.bread! / UNIT).toBeLessThanOrEqual(150);
    expect(later.report.sold.bread! / UNIT).toBeGreaterThan(20);
    expect(later.state.money - state.money).toBe(later.report.earned);
  });
});

describe('pedidos', () => {
  it('só pedem o que a vila já produziu e pagam acima do mercado', () => {
    const state = town(['market'], 6);
    state.totals.produced = { rope: 10 * UNIT };
    const [offer] = advance(state, 1).state.trade.contracts;
    expect(offer!.resource).toBe('rope');
    expect(offer!.reward).toBeGreaterThan(offer!.amount * 9 * UNIT);
  });

  it('entregar paga; expirar não custa nada', () => {
    const state = town(['market'], 6);
    state.totals.produced = { rope: 10 * UNIT };
    home(state).stock = { fish: 5000 * UNIT, rope: 100 * UNIT };
    const offered = advance(state, 1).state;
    const offer = offered.trade.contracts[0]!;
    const paid = applyCommand(offered, { type: 'deliver', contractId: offer.id });
    expect(paid.money - offered.money).toBe(offer.reward);
    expect(paid.trade.contracts).toHaveLength(0);

    const expired = advance(offered, 10 * HOUR).state;
    expect(expired.trade.contracts.some((c) => c.id === offer.id)).toBe(false);
    expect(expired.money).toBeGreaterThanOrEqual(offered.money);
    expect(expired.totals.contracts).toBe(0);
  });
});

describe('objetivos', () => {
  it('concluem em ordem e entregam a recompensa', () => {
    const state = town(['lumberCamp', 'hut'], 6);
    const { state: after, report } = advance(state, 2);
    expect(report.goals).toEqual(['lumber', 'hut']);
    expect(after.money).toBe(20 * UNIT);
  });
});

it('mesma semente, mesmo futuro', () => {
  const state = town(['market', 'pier'], 6);
  expect(advance(state, 3000).state).toEqual(advance(advance(state, 1234).state, 1766).state);
});
