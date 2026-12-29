import { z } from 'zod';
import { BUILDING_TYPE_IDS } from '../content/buildings';
import { ISLAND_IDS, LOT_IDS } from '../content/islands';
import { NATURAL_STOCK_IDS } from '../content/nature';
import { RESOURCE_IDS } from '../content/resources';
import type { GameState } from '../engine/core/state';
import { addLots } from './migrations';

const FORMAT = 'tidelands-save';
/** Ao mudar o formato: some 1, adicione a migração e guarde um save antigo em tests/fixtures. */
export const SAVE_VERSION = 2;

const quantity = z.int().nonnegative();
const amounts = z.partialRecord(z.enum(RESOURCE_IDS), quantity);

const gameState: z.ZodType<GameState> = z.object({
  step: quantity,
  nextBuildingId: z.int().positive(),
  islands: z
    .array(
      z.object({
        id: z.enum(ISLAND_IDS),
        stock: amounts,
        nature: z.record(z.enum(NATURAL_STOCK_IDS), quantity),
        buildings: z
          .array(
            z.object({
              id: z.string().min(1).max(40),
              type: z.enum(BUILDING_TYPE_IDS),
              lot: z.enum(LOT_IDS),
              construction: quantity.nullable(),
              paused: z.boolean(),
              progress: quantity.nullable(),
              input: amounts,
              output: amounts,
            }),
          )
          .max(1000),
        clearing: z.partialRecord(z.enum(LOT_IDS), quantity),
        driftwood: z.object({ pieces: quantity, steps: quantity }),
      }),
    )
    .min(1),
});

const unique = (values: string[]) => new Set(values).size === values.length;

const saveFile = z.object({
  format: z.literal(FORMAT),
  version: z.literal(SAVE_VERSION),
  savedAt: quantity,
  carryMs: quantity,
  state: gameState
    .refine((s) => unique(s.islands.flatMap((i) => i.buildings.map((b) => b.id))), 'ids de prédios repetidos')
    .refine((s) => s.islands.every((i) => unique(i.buildings.map((b) => b.lot))), 'dois prédios no mesmo lote'),
});

export type SaveFile = z.infer<typeof saveFile>;
type RawSave = Record<string, unknown>;
export type Migrations = Record<number, (save: RawSave) => RawSave>;

/** A chave é a versão de origem; cada migração leva à seguinte. */
const migrations: Migrations = { 1: addLots };

/** Só aplica migrações; o resultado ainda precisa ser validado. */
export function migrate(save: RawSave, steps: Migrations, target: number): RawSave {
  let current = save;
  for (let v = save.version as number; v < target; v++) {
    const step = steps[v];
    if (!step) throw new Error(`Falta a migração da versão ${v}`);
    current = { ...step(current), version: v + 1 };
  }
  return current;
}

export type ParseResult = { ok: true; save: SaveFile } | { ok: false; error: 'not-a-save' | 'newer' | 'damaged' };

export function parseSave(raw: unknown): ParseResult {
  const header = z.looseObject({ format: z.literal(FORMAT), version: z.int().positive() }).safeParse(raw);
  if (!header.success) return { ok: false, error: 'not-a-save' };
  if (header.data.version > SAVE_VERSION) return { ok: false, error: 'newer' };
  try {
    const result = saveFile.safeParse(migrate(header.data, migrations, SAVE_VERSION));
    return result.success ? { ok: true, save: result.data } : { ok: false, error: 'damaged' };
  } catch {
    return { ok: false, error: 'damaged' };
  }
}

export function parseSaveText(text: string): ParseResult {
  try {
    return parseSave(JSON.parse(text));
  } catch {
    return { ok: false, error: 'not-a-save' };
  }
}

export const createSave = (state: GameState, savedAt: number, carryMs: number): SaveFile => ({
  format: FORMAT,
  version: SAVE_VERSION,
  savedAt,
  carryMs,
  state,
});
