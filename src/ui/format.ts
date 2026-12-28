import { UNIT } from '../engine/core/units';

const number = new Intl.NumberFormat('pt-BR');

/** Milésimos do motor para unidades inteiras na tela. */
export const formatQty = (milli: number) => number.format(Math.floor(milli / UNIT));

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${Math.floor(seconds)} s`;
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  if (hours === 0) return `${minutes} min`;
  return minutes % 60 === 0 ? `${number.format(hours)} h` : `${number.format(hours)} h ${minutes % 60} min`;
}

export const formatDate = (ms: number) =>
  new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
