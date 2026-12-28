import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { parseSave, type SaveFile } from './format';
import { shouldRotate } from './rotation';

type Slot = 'current' | 'recent' | 'older' | 'beforeImport';

interface Schema extends DBSchema {
  saves: { key: Slot; value: SaveFile };
}

export type LoadResult =
  | { kind: 'empty' }
  | { kind: 'loaded'; save: SaveFile; fromBackup: boolean }
  /** Há dados, mas não podem ser usados. Nada foi alterado. */
  | { kind: 'newer' | 'damaged'; raw: unknown };

export class SaveDatabase {
  private constructor(private readonly db: IDBPDatabase<Schema>) {}

  static async open(): Promise<SaveDatabase> {
    return new SaveDatabase(
      await openDB<Schema>('tidelands', 1, { upgrade: (db) => void db.createObjectStore('saves') }),
    );
  }

  async load(): Promise<LoadResult> {
    let unusable: unknown;
    for (const slot of ['current', 'recent', 'older'] as const) {
      const raw = await this.db.get('saves', slot);
      if (raw === undefined) continue;
      const parsed = parseSave(raw);
      if (parsed.ok) return { kind: 'loaded', save: parsed.save, fromBackup: slot !== 'current' || unusable !== undefined };
      // Um save mais novo é válido, só que para outra versão: não cair para uma cópia antiga.
      if (parsed.error === 'newer') return { kind: 'newer', raw };
      unusable ??= raw;
    }
    return unusable === undefined ? { kind: 'empty' } : { kind: 'damaged', raw: unusable };
  }

  async save(save: SaveFile): Promise<void> {
    const tx = this.db.transaction('saves', 'readwrite');
    const [current, recent] = await Promise.all([tx.store.get('current'), tx.store.get('recent')]);
    if (current && parseSave(current).ok && shouldRotate(recent, save.savedAt)) {
      if (recent) void tx.store.put(recent, 'older');
      void tx.store.put(current, 'recent');
    }
    void tx.store.put(save, 'current');
    await tx.done;
  }

  async readBeforeImport(): Promise<SaveFile | null> {
    const parsed = parseSave(await this.db.get('saves', 'beforeImport'));
    return parsed.ok ? parsed.save : null;
  }

  /** Troca o save atual guardando uma cópia dele, tudo ou nada. */
  async replace(previous: SaveFile, next: SaveFile): Promise<void> {
    const tx = this.db.transaction('saves', 'readwrite');
    void tx.store.put(previous, 'beforeImport');
    void tx.store.put(next, 'current');
    await tx.done;
  }
}
