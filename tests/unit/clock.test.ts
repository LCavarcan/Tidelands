import { describe, expect, it } from 'vitest';
import { catchUp, OFFLINE_LIMIT_MS, type Timeline } from '../../src/app/clock';
import { newGame } from '../../src/engine/core/state';

const T0 = 1_800_000_000_000;
const HOUR = 3_600_000;
const start = (): Timeline => ({ state: newGame(), lastSeenAt: T0, carryMs: 0 });

describe('catchUp', () => {
  it('8 h fechado é idêntico a 8 h aberto', () => {
    const closed = catchUp(start(), T0 + 8 * HOUR).timeline;
    let open = start();
    for (let t = T0 + 1000; t <= T0 + 8 * HOUR; t += 1000) open = catchUp(open, t).timeline;
    expect(open).toEqual(closed);
    expect(closed.state.step).toBe(2880);
  });

  it('intervalos irregulares não perdem nem criam tempo', () => {
    let irregular = start();
    let t = T0;
    for (let i = 0; t < T0 + HOUR; i++) {
      t = Math.min(T0 + HOUR, t + 137 + ((i * 7919) % 45_000));
      irregular = catchUp(irregular, t).timeline;
    }
    expect(irregular).toEqual(catchUp(start(), T0 + HOUR).timeline);
  });

  it('para no limite offline e informa o tempo descartado', () => {
    const result = catchUp(start(), T0 + 30 * HOUR);
    expect(result.report.steps).toBe(OFFLINE_LIMIT_MS / 10_000);
    expect(result.discardedMs).toBe(22 * HOUR);
  });

  it('relógio atrasado não avança nem trava o jogo', () => {
    const back = catchUp(start(), T0 - 5 * HOUR);
    expect(back.report.steps).toBe(0);
    expect(catchUp(back.timeline, T0 - 4 * HOUR).report.steps).toBe(360);
  });
});
