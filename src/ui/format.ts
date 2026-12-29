import { UNIT } from '../engine/core/units';

const number = new Intl.NumberFormat('pt-BR');

/** Milésimos do motor para unidades inteiras na tela. */
export const formatQty = (milli: number) => number.format(Math.floor(milli / UNIT));

/** Preços e vendas pequenas precisam de uma casa decimal. */
const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
export const formatCoins = (milli: number) => decimal.format(Math.floor(milli / 100) / 10);
export const formatPercent = (milli: number) => `${Math.round(milli / 10)}%`;

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${Math.floor(seconds)} s`;
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  if (hours === 0) return `${minutes} min`;
  return minutes % 60 === 0 ? `${number.format(hours)} h` : `${number.format(hours)} h ${minutes % 60} min`;
}

/** Ciclos de produção: os segundos importam para comparar níveis. */
export function formatCycle(seconds: number): string {
  const total = Math.round(seconds);
  if (total < 60) return `${total} s`;
  return total % 60 === 0 ? `${total / 60} min` : `${Math.floor(total / 60)} min ${total % 60} s`;
}

export const formatDate = (ms: number) =>
  new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
