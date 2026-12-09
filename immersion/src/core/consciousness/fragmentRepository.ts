import { decodeFragmentBackup, encodeFragmentBackup, parseFragment, planFragmentMerge, sameFragment, type DreamFragment } from './fragments.js';

/**
 * Additive SQLite storage, not attached to app startup. A future integration
 * must use the shared vault transaction coordinator, including erase/export.
 * This adapter is deliberately injected so tests cannot touch a real vault.
 */
export interface FragmentSql {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: string[]): Promise<unknown>;
  getAllAsync<T>(sql: string): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

export const FRAGMENT_SCHEMA = `CREATE TABLE IF NOT EXISTS phase2_fragments (
  id TEXT PRIMARY KEY NOT NULL,
  text TEXT NOT NULL CHECK(length(text) > 0),
  captured_at TEXT NOT NULL
);`;
const SELECT = 'SELECT id, text, captured_at AS capturedAt FROM phase2_fragments ORDER BY captured_at DESC, id ASC';
const INSERT = 'INSERT INTO phase2_fragments(id, text, captured_at) VALUES (?, ?, ?)';
const tails = new WeakMap<FragmentSql, Promise<void>>();

function serial<T>(db: FragmentSql, task: () => Promise<T>): Promise<T> {
  const pending = (tails.get(db) ?? Promise.resolve()).then(task);
  const tail = pending.then(() => undefined, () => undefined);
  tails.set(db, tail);
  void tail.then(() => { if (tails.get(db) === tail) tails.delete(db); });
  return pending;
}

export class FragmentRepository {
  constructor(private readonly db: FragmentSql) {}
  /** Explicit acceptance/test call only; never implicitly create a vault on read. */
  initialize(): Promise<void> {
    return serial(this.db, () => this.db.execAsync(FRAGMENT_SCHEMA));
  }
  private async read(): Promise<DreamFragment[]> {
    return (await this.db.getAllAsync<DreamFragment>(SELECT)).map(parseFragment);
  }
  list(): Promise<DreamFragment[]> {
    return serial(this.db, () => this.read());
  }
  save(record: DreamFragment): Promise<DreamFragment> {
    const checked = parseFragment(record);
    return serial(this.db, async () => {
      await this.merge([checked]);
      return checked;
    });
  }
  exportBackup(): Promise<string> {
    return serial(this.db, async () => encodeFragmentBackup(await this.read()));
  }
  restoreBackup(json: string): Promise<{ inserted: number; unchanged: number }> {
    const incoming = decodeFragmentBackup(json);
    return serial(this.db, () => this.merge(incoming));
  }
  private async merge(incoming: readonly DreamFragment[]) {
    let inserted = 0;
    let unchanged = 0;
    await this.db.withTransactionAsync(async () => {
      const plan = planFragmentMerge(await this.read(), incoming);
      for (const record of plan.insert) {
        await this.db.runAsync(INSERT, [record.id, record.text, record.capturedAt]);
      }
      const verified = new Map((await this.read()).map(record => [record.id, record]));
      for (const record of incoming) {
        const stored = verified.get(record.id);
        if (!stored || !sameFragment(stored, record)) throw new Error('Fragment readback failed; rolling back.');
      }
      inserted = plan.insert.length;
      unchanged = plan.unchanged;
    });
    return { inserted, unchanged };
  }
}
