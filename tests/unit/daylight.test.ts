import { expect, test } from 'vitest';
import { darkness, gameTime } from '../../src/world/daylight';

test('o dia dura 24 minutos reais e começa às 8 h', () => {
  expect(gameTime(0)).toEqual({ day: 1, hour: 8 });
  expect(gameTime(16 * 6)).toEqual({ day: 2, hour: 0 });
  expect(gameTime(24 * 6)).toEqual({ day: 2, hour: 8 });
});

test('escuridão acompanha a hora', () => {
  expect([0, 6, 12, 19, 23].map(darkness)).toEqual([1, 0.5, 0, 0.5, 1]);
});
