import { describe, expect, it } from 'vitest';
import type { BuildingTypeId } from '../../src/content/buildings';
import type { Amounts } from '../../src/content/resources';
import { advance } from '../../src/engine/core/advance';
import { applyCommand } from '../../src/engine/core/commands';
import { newGame, type GameState } from '../../src/engine/core/state';
import { UNIT } from '../../src/engine/core/units';

const MINUTE = 6;
const HOUR = 60 * MINUTE;

function village(types: BuildingTypeId[], stock: Amounts = {}): GameState {
  const state = newGame();
  const island = state.islands[0]!;
  island.stock = stock;
  island.buildings = types.map((type) => ({ id: type, type, paused: false, progress: null, input: {}, output: {} }));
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
    const { state, report } = advance(newGame(), 20 * HOUR);
    for (const id of ['fish', 'wood', 'wheat', 'flour', 'bread'] as const) {
      expect(total(state, id)).toBe((report.produced[id] ?? 0) - (report.consumed[id] ?? 0));
    }
    expect(report.produced.bread).toBeGreaterThan(0);
  });

  it('nunca gera quantidade negativa ou fracionada, nem passa da capacidade', () => {
    let state = newGame();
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
