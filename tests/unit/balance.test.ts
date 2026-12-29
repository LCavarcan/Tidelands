import { expect, test } from 'vitest';
import { attentive, casual, hermit, simulate } from '../../tools/balance/bot';

// Jogadores simulados. Se uma mudança de números tirar o ritmo destas faixas, é para rever de propósito.

test('jogando direto, a vila próspera leva de 3 a 6 horas', () => {
  for (const seed of [1, 77]) {
    const { population } = simulate(attentive, 8, seed);
    expect(population[10]!.played).toBeLessThan(40);
    expect(population[40]!.played).toBeGreaterThan(180);
    expect(population[40]!.played).toBeLessThan(360);
  }
});

test('em sessões curtas, leva alguns dias', () => {
  const { population, state } = simulate(casual, 24 * 7);
  expect(population[40]!.real).toBeGreaterThan(1.5 * 1440);
  expect(population[40]!.real).toBeLessThan(5 * 1440);
  // Sobra conhecida: quem fica muito tempo fora acumula mais do que há para gastar no MVP (cerca de 13 mil
  // em melhorias). O teto evita que piore até os barcos (M5) darem um novo destino às moedas.
  expect(state.money / 1000).toBeLessThan(30_000);
});

test('ignorar o mercado atrasa, mas não trava', () => {
  const alone = simulate(hermit, 14).population[40]!;
  expect(alone.played).toBeGreaterThan(simulate(attentive, 8).population[40]!.played);
});
