import type { SaveFile } from './format';

const ROTATE_EVERY_MS = 10 * 60 * 1000;

/**
 * As cópias ficam espaçadas no tempo: se girassem a cada salvamento, um erro
 * contaminaria as três em menos de um minuto.
 */
export function shouldRotate(recent: Pick<SaveFile, 'savedAt'> | undefined, now: number): boolean {
  return !recent || Math.abs(now - recent.savedAt) >= ROTATE_EVERY_MS;
}
