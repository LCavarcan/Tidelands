import type { Amounts, ResourceId } from '../../content/resources';

export const STEP_SECONDS = 10;
export const STEP_MS = STEP_SECONDS * 1000;
/** O estado guarda milésimos inteiros, para nunca acumular erro de arredondamento. */
export const UNIT = 1000;
/** Progresso somado por passo em velocidade normal. */
export const FULL_SPEED = 1000;

export const entries = (amounts: Amounts) => Object.entries(amounts) as [ResourceId, number][];

export function add(target: Amounts, id: ResourceId, milli: number): void {
  target[id] = (target[id] ?? 0) + milli;
}

export const toMilli = (units: Amounts): Amounts =>
  Object.fromEntries(entries(units).map(([id, qty]) => [id, qty * UNIT]));
