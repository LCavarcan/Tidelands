import { create } from 'zustand';
import type { GoalId } from '../content/goals';
import { applyCommand, type Command } from '../engine/core/commands';
import { newGame, type GameState } from '../engine/core/state';
import { SaveDatabase } from '../persistence/database';
import { exportJson } from '../persistence/files';
import { createSave, type SaveFile } from '../persistence/format';
import { AWAY_AFTER_MS, catchUp, type CatchUp, type Timeline } from './clock';
import { acquireTabLock } from './tabLock';

const TICK_MS = 1000;
const AUTOSAVE_MS = 15_000;

export type Phase =
  | { kind: 'loading' }
  | { kind: 'playing' }
  | { kind: 'otherTab' }
  | { kind: 'unusableSave'; reason: 'newer' | 'damaged'; raw: unknown };

interface GameStore {
  phase: Phase;
  game: GameState;
  /** Resumo da última ausência, até ser dispensado. */
  absence: CatchUp | null;
  /** Objetivos concluídos com o jogo aberto, até o aviso sumir. */
  goalsReached: GoalId[];
  recoveredFromBackup: boolean;
  /** Falso quando o aparelho não está gravando o progresso. */
  saving: boolean;
  canUndoImport: boolean;
}

export const useGame = create<GameStore>(() => ({
  phase: { kind: 'loading' },
  game: newGame(),
  absence: null,
  goalsReached: [],
  recoveredFromBackup: false,
  saving: true,
  canUndoImport: false,
}));

const { setState: set, getState: get } = useGame;

let timeline: Timeline = { state: get().game, lastSeenAt: Date.now(), carryMs: 0 };
let database: SaveDatabase | null = null;
let timers: number[] = [];
let writes: Promise<void> = Promise.resolve();

const isPlaying = () => get().phase.kind === 'playing';
const currentSave = () => createSave(timeline.state, timeline.lastSeenAt, timeline.carryMs);
const toTimeline = (save: SaveFile): Timeline => ({
  state: save.state,
  lastSeenAt: save.savedAt,
  carryMs: save.carryMs,
});

function tick(): void {
  const result = catchUp(timeline, Date.now());
  timeline = result.timeline;
  if (result.report.steps === 0) return;
  const away = result.elapsedMs >= AWAY_AFTER_MS;
  const { goals } = result.report;
  set({ game: timeline.state, ...(away ? { absence: result } : goals.length > 0 && { goalsReached: goals }) });
}

/** Grava em fila, para um salvamento antigo nunca terminar depois de um novo. */
export function saveNow(): Promise<void> {
  writes = writes.then(async () => {
    if (!database || !isPlaying()) return;
    try {
      try {
        await database.save(currentSave());
      } catch {
        // O iOS às vezes derruba a conexão com o app em segundo plano; reabrir resolve.
        database = await SaveDatabase.open();
        await database.save(currentSave());
      }
      set({ saving: true });
    } catch (error) {
      console.error('Falha ao salvar', error);
      set({ saving: false });
    }
  });
  return writes;
}

function stop(phase: Phase): void {
  timers.forEach(clearInterval);
  timers = [];
  set({ phase });
}

function play(from: Timeline): void {
  timeline = from;
  set({ phase: { kind: 'playing' }, game: from.state });
  tick();
  timers = [window.setInterval(tick, TICK_MS), window.setInterval(() => void saveNow(), AUTOSAVE_MS)];
  void saveNow();
}

export async function startGame(takeOver = false): Promise<void> {
  if (!(await acquireTabLock(takeOver, () => stop({ kind: 'otherTab' })))) {
    set({ phase: { kind: 'otherTab' } });
    return;
  }
  try {
    database ??= await SaveDatabase.open();
    const loaded = await database.load();
    if (loaded.kind === 'newer' || loaded.kind === 'damaged') {
      set({ phase: { kind: 'unusableSave', reason: loaded.kind, raw: loaded.raw } });
      return;
    }
    set({ canUndoImport: (await database.readBeforeImport()) !== null });
    if (loaded.kind === 'loaded') {
      set({ recoveredFromBackup: loaded.fromBackup });
      play(toTimeline(loaded.save));
      return;
    }
  } catch (error) {
    // Sem armazenamento (alguns modos anônimos) ainda dá para jogar, com aviso.
    console.error('Armazenamento indisponível', error);
    database = null;
    set({ saving: false });
  }
  startNewGame();
}

export function startNewGame(): void {
  play({ state: newGame(Math.floor(Math.random() * 2 ** 32)), lastSeenAt: Date.now(), carryMs: 0 });
}

/** Devolve se o comando teve efeito. */
export function dispatch(command: Command): boolean {
  if (!isPlaying()) return false;
  tick();
  const state = applyCommand(timeline.state, command);
  if (state === timeline.state) return false;
  timeline = { ...timeline, state };
  set({ game: state });
  void saveNow();
  return true;
}

export function exportSave(): Promise<void> {
  tick();
  const day = new Date().toISOString().slice(0, 10);
  return exportJson(currentSave(), `tidelands-${day}.json`);
}

/** Substitui o jogo atual, guardando uma cópia dele. Rejeita se não conseguir gravar. */
export async function importSave(save: SaveFile): Promise<void> {
  tick();
  const previous = currentSave();
  if (database) {
    await writes;
    await database.replace(previous, save);
    set({ canUndoImport: true });
  }
  stop({ kind: 'loading' });
  set({ absence: null, goalsReached: [] });
  play(toTimeline(save));
}

export async function undoImport(): Promise<void> {
  const previous = await database?.readBeforeImport();
  if (previous) await importSave(previous);
}

export const dismissAbsence = () => set({ absence: null });
export const dismissGoals = () => set({ goalsReached: [] });
export const dismissRecovery = () => set({ recoveredFromBackup: false });

document.addEventListener('visibilitychange', () => {
  if (!isPlaying()) return;
  tick();
  if (document.visibilityState === 'hidden') void saveNow();
});
window.addEventListener('pagehide', () => void saveNow());
