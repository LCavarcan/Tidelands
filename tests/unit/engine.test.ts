import { describe, expect, it } from 'vitest';
import { BUILDING_TYPE_IDS, type BuildingTypeId } from '../../src/content/buildings';
import { LOT_IDS } from '../../src/content/islands';
import type { Amounts } from '../../src/content/resources';
import { advance } from '../../src/engine/core/advance';
import { applyCommand } from '../../src/engine/core/commands';
import { createBuilding, newGame, type GameState } from '../../src/engine/core/state';
import { buildProblem } from '../../src/engine/systems/construction';
import { UNIT } from '../../src/engine/core/units';

const MINUTE = 6;
const HOUR = 60 * MINUTE;

function village(types: BuildingTypeId[], stock: Amounts = {}): GameState {
  const state = newGame();
  const island = state.islands[0]!;
  island.stock = stock;
  island.buildings = types.map((type, i) => createBuilding(type, type, LOT_IDS[i]!));
  return state;
}
const home = (s: GameState) => s.islands[0]!;
const find = (s: GameState, id: string) => home(s).buildings.find((b) => b.id === id)!;

/** Tudo que existe de um recurso, em estoque e nos prédios. */
function total(state: GameState, id: keyof Amounts): number {
  const island = home(state);
  return island.buildings.reduce(
    (sum, b) => sum + (b.input[id] ?? 0) + (b.output[id] ?? 0),
    island.stock[id] ?? 0,
  );
}

describe('produção', () => {
  it('entrega só ao fim do ciclo, sem perder tempo entre ciclos', () => {
    const start = village(['wheatField']);
    expect(find(advance(start, 11).state, 'wheatField').output.wheat ?? 0).toBe(0);
    expect(find(advance(start, 12).state, 'wheatField').output.wheat).toBe(4 * UNIT);
    expect(find(advance(start, 24).state, 'wheatField').output.wheat).toBe(8 * UNIT);
  });

  it('para com a saída cheia e volta depois da coleta', () => {
    const full = advance(village(['wheatField']), HOUR);
    expect(find(full.state, 'wheatField').output.wheat).toBe(20 * UNIT);
    expect(full.report.idle.wheatField?.outputFull).toBe(HOUR - 60);

    const collected = applyCommand(full.state, { type: 'collect', buildingId: 'wheatField' });
    expect(home(collected).stock.wheat).toBe(20 * UNIT);
    expect(find(advance(collected, 12).state, 'wheatField').output.wheat).toBe(4 * UNIT);
  });

  it('informa qual insumo falta', () => {
    expect(advance(village(['bakery'], { flour: 3 * UNIT }), 1).report.idle.bakery).toEqual({ 'missing:wood': 1 });
    expect(advance(village(['bakery'], { wood: 9 * UNIT }), 1).report.idle.bakery).toEqual({ 'missing:flour': 1 });
  });

  it('transforma insumos na proporção da receita', () => {
    const { state, report } = advance(village(['mill'], { wheat: 9 * UNIT }), HOUR);
    expect(report.produced.flour).toBe(6 * UNIT);
    expect(total(state, 'wheat')).toBe(1 * UNIT);
  });

  it('pausar congela o ciclo sem perder o progresso', () => {
    const half = advance(village(['wheatField']), 6).state;
    const paused = applyCommand(half, { type: 'setPaused', buildingId: 'wheatField', paused: true });
    const later = advance(paused, HOUR).state;
    expect(find(later, 'wheatField').progress).toBe(find(half, 'wheatField').progress);
    const resumed = applyCommand(later, { type: 'setPaused', buildingId: 'wheatField', paused: false });
    expect(find(advance(resumed, 6).state, 'wheatField').output.wheat).toBe(4 * UNIT);
  });
});

describe('estoque', () => {
  it('coleta apenas o que cabe e não perde o resto', () => {
    const full = advance(village(['pier'], { fish: 90 * UNIT }), HOUR).state;
    const after = applyCommand(full, { type: 'collect', buildingId: 'pier' });
    expect(home(after).stock.fish).toBe(100 * UNIT);
    expect(find(after, 'pier').output.fish).toBe(10 * UNIT);
    expect(applyCommand(after, { type: 'collect', buildingId: 'pier' })).toBe(after);
  });

  it('carregadores respeitam a capacidade por passo', () => {
    const start = village(['pier', 'warehouse']);
    find(start, 'pier').output = { fish: 20 * UNIT };
    expect(home(advance(start, 3).state).stock.fish).toBe(6 * UNIT);
  });
});

describe('natureza', () => {
  it('se recupera sem extração, mesmo a partir da reserva mínima', () => {
    const start = village([]);
    home(start).nature.shoal = 100 * UNIT;
    const after = home(advance(start, 24 * HOUR).state).nature.shoal;
    expect(after).toBeGreaterThan(1000 * UNIT);
    expect(after).toBeLessThanOrEqual(2000 * UNIT);
  });

  it('pesca excessiva reduz a produção sem extinguir o cardume', () => {
    const start = village(['pier', 'pier', 'pier', 'pier', 'pier', 'pier']);
    home(start).buildings.forEach((b, i) => (b.id = `p${i}`));
    let state = start;
    const perHour: number[] = [];
    for (let h = 0; h < 60; h++) {
      let fish = 0;
      for (let m = 0; m < 6; m++) {
        const next = advance(state, 10 * MINUTE);
        fish += next.report.produced.fish ?? 0;
        state = next.state;
        for (const b of home(state).buildings) b.output = {};
      }
      perHour.push(fish);
    }
    expect(perHour.at(-1)!).toBeLessThan(perHour[0]! / 2);
    expect(perHour.at(-1)!).toBeGreaterThan(0);
    expect(home(state).nature.shoal).toBeGreaterThanOrEqual(100 * UNIT);
  });
});

describe('vila completa', () => {
  it('conserva a matéria: existente = produzido - consumido', () => {
    const { state, report } = advance(village(BUILDING_TYPE_IDS), 20 * HOUR);
    for (const id of ['fish', 'wood', 'stone', 'planks', 'wheat', 'flour', 'bread'] as const) {
      expect(total(state, id)).toBe((report.produced[id] ?? 0) - (report.consumed[id] ?? 0));
    }
    expect(report.produced.bread).toBeGreaterThan(0);
  });

  it('nunca gera quantidade negativa ou fracionada, nem passa da capacidade', () => {
    let state = village(BUILDING_TYPE_IDS);
    for (let i = 0; i < 2000; i++) {
      state = advance(state, 1).state;
      const island = home(state);
      const values = [island.stock, island.nature, ...island.buildings.flatMap((b) => [b.input, b.output])].flatMap(
        (r) => Object.values(r),
      );
      if (!values.every((v) => Number.isSafeInteger(v) && v >= 0)) throw new Error(`inválido no passo ${i}`);
      if (!Object.values(island.stock).every((v) => v <= 500 * UNIT)) throw new Error(`excesso no passo ${i}`);
    }
  });

  it('não altera o estado recebido', () => {
    const start = newGame();
    const copy = structuredClone(start);
    advance(start, 100);
    expect(start).toEqual(copy);
  });
});

describe('construção', () => {
  const build = (s: GameState, lot: 'f1' | 'f2' | 'p1' | 'p6', building: BuildingTypeId) =>
    applyCommand(s, { type: 'build', lot, building });

  it('cobra o custo, leva o tempo da obra e só então produz', () => {
    const start = build(newGame(), 'f1', 'lumberCamp');
    expect(home(start).stock.wood).toBe(25 * UNIT);
    const site = (s: GameState) => home(s).buildings[1]!;
    expect(site(advance(start, 5).state).construction).toBe(1);
    const done = advance(start, 6);
    expect(site(done.state).construction).toBeNull();
    expect(done.report.built).toEqual(['lumberCamp']);
    expect(site(advance(done.state, 12).state).output.wood).toBe(3 * UNIT);
  });

  it('recusa terreno errado, lote ocupado, mato, falta de recursos e segunda obra', () => {
    const start = newGame();
    expect(buildProblem(home(start), 'p1', 'lumberCamp')).toBe('terrain');
    expect(buildProblem(home(start), 'c2', 'pier')).toBe('occupied');
    expect(buildProblem(home(start), 'p6', 'wheatField')).toBe('overgrown');
    expect(buildProblem(home(start), 'p1', 'bakery')).toBe('cost');
    expect(build(start, 'p1', 'bakery')).toBe(start);
    const busy = build(start, 'p1', 'wheatField');
    expect(buildProblem(home(busy), 'f1', 'lumberCamp')).toBe('busy');
  });

  it('limpar um lote libera a construção', () => {
    const clearing = applyCommand(newGame(), { type: 'clearLot', lot: 'p6' });
    expect(buildProblem(home(clearing), 'p6', 'wheatField')).toBe('overgrown');
    const cleared = advance(clearing, 12).state;
    expect(buildProblem(home(cleared), 'p6', 'wheatField')).toBeNull();
    expect(applyCommand(cleared, { type: 'clearLot', lot: 'p6' })).toBe(cleared);
  });

  it('cancelar a obra devolve tudo; demolir devolve metade e o que estava guardado', () => {
    const site = build(newGame(), 'f1', 'lumberCamp');
    expect(home(applyCommand(site, { type: 'demolish', buildingId: 'b2' })).stock.wood).toBe(40 * UNIT);
    const working = advance(site, 6 + 12).state;
    const after = applyCommand(working, { type: 'demolish', buildingId: 'b2' });
    expect(home(after).stock.wood).toBe((25 + 7 + 3) * UNIT);
    expect(home(after).buildings).toHaveLength(1);
  });

  it('armazém em obra ainda não ajuda', () => {
    const state = village(['pier', 'warehouse']);
    find(state, 'warehouse').construction = 1000;
    const later = advance(state, HOUR).state;
    expect(home(later).stock.fish ?? 0).toBe(0);
  });
});

describe('partida nova', () => {
  it('sem nada no estoque ainda há saída: a praia traz madeira', () => {
    let state = newGame();
    home(state).stock = {};
    for (let i = 0; i < 8; i++) {
      state = applyCommand(state, { type: 'gatherDriftwood' });
      state = advance(state, 2 * MINUTE).state;
    }
    expect(home(state).stock.wood).toBe(16 * UNIT);
    expect(buildProblem(home(state), 'f1', 'lumberCamp')).toBeNull();
  });

  it('um jogador simples ergue os oito tipos de prédio em poucas horas', () => {
    const plan = [
      ['lumberCamp', 'f1'], ['quarry', 'r1'], ['sawmill', 'p1'], ['wheatField', 'p3'],
      ['mill', 'p4'], ['warehouse', 'p5'], ['bakery', 'p2'],
    ] as const;
    let state = newGame();
    let next = 0;
    let minutes = 0;
    for (; minutes < 600 && (next < plan.length || home(state).buildings.some((b) => b.construction !== null)); minutes++) {
      state = applyCommand(state, { type: 'collectAll' });
      state = applyCommand(state, { type: 'gatherDriftwood' });
      const item = plan[next];
      if (item) {
        const built = applyCommand(state, { type: 'build', lot: item[1], building: item[0] });
        if (built !== state) next++;
        state = built;
      }
      state = advance(state, MINUTE).state;
    }
    console.info(`vila completa em ${minutes} min`);
    expect(minutes).toBeGreaterThan(30);
    expect(minutes).toBeLessThan(240);
    expect(advance(state, HOUR).report.produced.bread).toBeGreaterThan(0);
  });
});
