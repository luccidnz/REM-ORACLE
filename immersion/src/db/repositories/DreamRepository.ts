import type { SQLiteDatabase } from 'expo-sqlite';
import * as FileSystem from 'expo-file-system/legacy';
import { analyseDream, ENGINE_VERSION } from '@/core/analysis/deterministicAnalyzer';
import { buildConnections } from '@/core/map/similarity';
import { deriveClusterId, initialPosition, layoutDreams } from '@/core/map/layout';
import type { DreamConnection, DreamDraft, DreamRecord } from '@/core/models';
import { refreshSavedReading } from '@/core/analysis/refreshSavedReading';
import { stableId } from '@/utils/hash';
import { getDatabase } from '../database';
import { missingVaultRecords } from '@/core/map/vaultMerge';
import {verifyVaultIdentities} from '@/core/map/vaultIntegrity';
import { VaultEchoService } from '@/services/backup/VaultEchoService';
import { withVaultEchoLock } from '@/services/backup/echoStorage';

interface DreamRow {
  id: string;
  title: string;
  content: string;
  dream_date: string;
  created_at: string;
  updated_at: string;
  is_lucid: number;
  audio_uri: string | null;
  analysis_json: string;
  position_x: number;
  position_y: number;
  position_z: number;
  cluster_id: string;
  is_pinned: number;
  is_favourite: number;
}

interface ConnectionRow {
  id: string;
  from_dream_id: string;
  to_dream_id: string;
  score: number;
  reasons_json: string;
  shared_symbols_json: string;
}

function rowToDream(row: DreamRow): DreamRecord {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    dreamDate: row.dream_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isLucid: row.is_lucid === 1,
    audioUri: row.audio_uri,
    analysis: JSON.parse(row.analysis_json) as DreamRecord['analysis'],
    position: { x: row.position_x, y: row.position_y, z: row.position_z },
    clusterId: row.cluster_id,
    isPinned: row.is_pinned === 1,
    isFavourite: row.is_favourite === 1,
  };
}

function rowToConnection(row: ConnectionRow): DreamConnection {
  return {
    id: row.id,
    fromDreamId: row.from_dream_id,
    toDreamId: row.to_dream_id,
    score: row.score,
    reasons: JSON.parse(row.reasons_json) as DreamConnection['reasons'],
    sharedSymbols: JSON.parse(row.shared_symbols_json) as string[],
  };
}

async function deleteLocalAudio(uri: string | null | undefined): Promise<void> {
  if (!uri?.startsWith('file://')) return;
  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch {
    // An orphaned/missing audio file must never block deletion of its dream record.
  }
}

async function writeGraph(db: SQLiteDatabase, dreams: DreamRecord[]): Promise<DreamRecord[]> {
  const laidOut = layoutDreams(dreams);
  const updatedDreams = dreams.map((dream) => ({ ...dream, position: laidOut.get(dream.id) ?? dream.position }));
  const connections = buildConnections(updatedDreams, { threshold: 0.22, maxPerNode: 6 });

  for (const dream of updatedDreams) {
    await db.runAsync(
      'UPDATE dreams SET position_x = ?, position_y = ?, position_z = ? WHERE id = ?',
      [dream.position.x, dream.position.y, dream.position.z, dream.id],
    );
  }
  await db.runAsync('DELETE FROM dream_connections');
  for (const connection of connections) {
    await db.runAsync(
      `INSERT INTO dream_connections(id, from_dream_id, to_dream_id, score, reasons_json, shared_symbols_json)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        connection.id,
        connection.fromDreamId,
        connection.toDreamId,
        connection.score,
        JSON.stringify(connection.reasons),
        JSON.stringify(connection.sharedSymbols),
      ],
    );
  }
  return updatedDreams;
}

// Serialize repository operations on the same database. Expo web does not support
// exclusive transactions, so no other repository operation should join a write.
const operationTails = new WeakMap<SQLiteDatabase, Promise<void>>();
function serialOperation<T>(db: SQLiteDatabase, task:()=>Promise<T>):Promise<T>{
  const before=operationTails.get(db)??Promise.resolve();
  const run=before.then(()=>withVaultEchoLock(task));
  const tail=run.then(()=>undefined,()=>undefined);
  operationTails.set(db,tail);
  void tail.then(()=>{if(operationTails.get(db)===tail)operationTails.delete(db);});
  return run;
}
async function readDreams(db:SQLiteDatabase):Promise<DreamRecord[]>{
  return (await db.getAllAsync<DreamRow>('SELECT * FROM dreams ORDER BY dream_date DESC, created_at DESC')).map(rowToDream);
}

// All vault entry points share this promise, including the parallel initial
// reads of dreams and connections. Retry a rolled-back upgrade on next access.
const ready = new WeakMap<SQLiteDatabase, Promise<void>>();

async function prepareReadings(db: SQLiteDatabase): Promise<void> {
  const marker = await db.getFirstAsync<{ value: string }>('SELECT value FROM app_meta WHERE key = ?', ['reading_engine']);
  if (marker?.value === ENGINE_VERSION) return;
  await db.withTransactionAsync(async () => {
    const rows = await db.getAllAsync<DreamRow>('SELECT * FROM dreams ORDER BY dream_date DESC, created_at DESC');
    const dreams = rows.map(rowToDream);
    const refreshed = dreams.map(refreshSavedReading);
    let changed = false;
    for (const [i, dream] of refreshed.entries()) {
      if (dream === dreams[i]) continue;
      changed = true;
      await db.runAsync('UPDATE dreams SET analysis_json = ?, cluster_id = ? WHERE id = ?', [JSON.stringify(dream.analysis), dream.clusterId, dream.id]);
    }
    if (changed) await writeGraph(db, refreshed);
    verifyVaultIdentities(dreams,await readDreams(db));
    await db.runAsync('INSERT OR REPLACE INTO app_meta(key, value) VALUES(?, ?)', ['reading_engine', ENGINE_VERSION]);
  });
}

async function getReadyDatabase(): Promise<SQLiteDatabase> {
  const db = await getDatabase();
  let pending = ready.get(db);
  if (!pending) {
    // Startup reading maintenance shares the same cross-context lock as writes.
    // getReadyDatabase is awaited before serialOperation, so there is no nested lock.
    pending = withVaultEchoLock(()=>prepareReadings(db)).catch(error => { ready.delete(db); throw error; });
    ready.set(db, pending);
  }
  await pending;
  return db;
}

async function captureVault(db:SQLiteDatabase){
  // A committed dream remains saved even if the optional second copy fails.
  try{await VaultEchoService.capture(await readDreams(db));}catch{VaultEchoService.noteReadFailure();}
}
async function mergeMissingUnderLock(db:SQLiteDatabase,records:DreamRecord[]):Promise<{added:number;skipped:number;total:number}>{
      const existing=await readDreams(db);
      const plan=missingVaultRecords(existing,records);
      // Portable backups cannot restore device-bound audio references.
      const missing=plan.missing.map(record=>refreshSavedReading({...record,audioUri:null}));
      const verify=async()=>{
        const confirmed=await readDreams(db);
        return verifyVaultIdentities([...existing,...missing],confirmed);
      };
      if(missing.length){
        await db.withTransactionAsync(async()=>{
          for(const dream of missing){
            await db.runAsync(
              `INSERT INTO dreams(id,title,content,dream_date,created_at,updated_at,is_lucid,audio_uri,analysis_json,position_x,position_y,position_z,cluster_id,is_pinned,is_favourite)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
              [dream.id,dream.title,dream.content,dream.dreamDate,dream.createdAt,dream.updatedAt,dream.isLucid?1:0,null,JSON.stringify(dream.analysis),dream.position.x,dream.position.y,dream.position.z,dream.clusterId,dream.isPinned?1:0,dream.isFavourite?1:0]
            );
          }
          await writeGraph(db,await readDreams(db));
          await verify(); // Any mismatch rolls back the entire merge.
        });
      }
      const total=await verify();
      if(missing.length)await captureVault(db);
      return {added:missing.length,skipped:plan.skipped,total};
}
export const DreamRepository = {
  async list(): Promise<DreamRecord[]> {
    const db = await getReadyDatabase();
    return serialOperation(db,()=>readDreams(db));
  },

  async get(id: string): Promise<DreamRecord | null> {
    const db = await getReadyDatabase();
    return serialOperation(db,async()=>{const row = await db.getFirstAsync<DreamRow>('SELECT * FROM dreams WHERE id = ?', [id]);return row ? rowToDream(row) : null;});
  },

  async listConnections(): Promise<DreamConnection[]> {
    const db = await getReadyDatabase();
    return serialOperation(db,async()=>{const rows = await db.getAllAsync<ConnectionRow>('SELECT * FROM dream_connections ORDER BY score DESC');return rows.map(rowToConnection);});
  },

  async create(draft: DreamDraft): Promise<DreamRecord> {
    const db = await getReadyDatabase();
    const now = new Date();
    const analysis = analyseDream(draft, now);
    const id = stableId(now.toISOString(), draft.title, draft.content.slice(0, 128));
    const clusterId = deriveClusterId({ analysis });
    const position = initialPosition(id, clusterId, analysis.valence, analysis.arousal);
    const dream: DreamRecord = {
      id,
      ...draft,
      audioUri: draft.audioUri ?? null,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      analysis,
      position,
      clusterId,
      isPinned: false,
      isFavourite: false,
    };

    return serialOperation(db,async()=>{
    let saved=dream;
    const existing=await readDreams(db);
    await db.withTransactionAsync(async()=>{
    await db.runAsync(
      `INSERT INTO dreams(
        id, title, content, dream_date, created_at, updated_at, is_lucid, audio_uri,
        analysis_json, position_x, position_y, position_z, cluster_id, is_pinned, is_favourite
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)`,
      [
        dream.id,
        dream.title,
        dream.content,
        dream.dreamDate,
        dream.createdAt,
        dream.updatedAt,
        dream.isLucid ? 1 : 0,
        dream.audioUri ?? null,
        JSON.stringify(dream.analysis),
        dream.position.x,
        dream.position.y,
        dream.position.z,
        dream.clusterId,
      ],
    );
    await writeGraph(db,await readDreams(db));
    const confirmed=await readDreams(db);
    verifyVaultIdentities([...existing,dream],confirmed);
    saved=confirmed.find(item=>item.id===id)!;
    });
    await captureVault(db);
    return saved;
    });
  },

  async updateFlags(id: string, patch: { isPinned?: boolean; isFavourite?: boolean }): Promise<void> {
    const db = await getReadyDatabase();
    if(patch.isPinned===undefined&&patch.isFavourite===undefined)return;
    await serialOperation(db,async()=>{
      const existing=await readDreams(db);
      if(!existing.some(d=>d.id===id))throw new Error('The dream is no longer available. Refresh the journal.');
      const updatedAt=new Date().toISOString();
      const expected=existing.map(d=>d.id===id?{...d,isPinned:patch.isPinned??d.isPinned,isFavourite:patch.isFavourite??d.isFavourite,updatedAt}:d);
      await db.withTransactionAsync(async()=>{
        await db.runAsync('UPDATE dreams SET is_pinned=COALESCE(?,is_pinned), is_favourite=COALESCE(?,is_favourite), updated_at=? WHERE id=?',[patch.isPinned===undefined?null:Number(patch.isPinned),patch.isFavourite===undefined?null:Number(patch.isFavourite),updatedAt,id]);
        verifyVaultIdentities(expected,await readDreams(db));
      });
      await captureVault(db);
    });
  },

  async remove(id: string): Promise<void> {
    const db = await getReadyDatabase();
    await serialOperation(db,async()=>{
      const row=await db.getFirstAsync<DreamRow>('SELECT * FROM dreams WHERE id = ?',[id]);
      if(!row)return;
      const existing=await readDreams(db);
      await VaultEchoService.guardSingleDeletion(existing,id);
      await VaultEchoService.invalidate();
      let retained=false;
      await db.withTransactionAsync(async()=>{
        await db.runAsync('DELETE FROM dream_connections WHERE from_dream_id=? OR to_dream_id=?',[id,id]);
        await db.runAsync('DELETE FROM dreams WHERE id = ?', [id]);
        const remaining=await readDreams(db);
        retained=Boolean(row.audio_uri&&remaining.some(d=>d.audioUri===row.audio_uri));
        await writeGraph(db,remaining);
        verifyVaultIdentities(existing.filter(d=>d.id!==id),await readDreams(db));
      });
      await captureVault(db);
      if(!retained)await deleteLocalAudio(row.audio_uri);
    });
  },

  // Accept only records already validated by the backup decoder. Existing IDs
  // always win, including flags, narrative and locally attached voice notes.
  async mergeMissing(records: DreamRecord[]): Promise<{added:number;skipped:number;total:number}> {
    const db=await getReadyDatabase();
    return serialOperation(db,()=>mergeMissingUnderLock(db,records));
  },
  async echoStatus(currentIds?:readonly string[]){return withVaultEchoLock(()=>VaultEchoService.status(currentIds));},
  async enableEcho(){
    const db=await getReadyDatabase();
    return serialOperation(db,async()=>{
      const records=await readDreams(db);
      await VaultEchoService.enable();
      await VaultEchoService.capture(records);
      return VaultEchoService.status();
    });
  },
  async disableEcho(){return withVaultEchoLock(()=>VaultEchoService.disable());},
  async recoverEcho(mayMutate:()=>boolean){
    const db=await getReadyDatabase();
    return serialOperation(db,async()=>{
      const records=await VaultEchoService.records();
      if(!records)return null;
      if(!mayMutate())throw new Error('Vault busy or unavailable; recovery was not started.');
      return mergeMissingUnderLock(db,records);
    });
  },

  async replaceAll(records: DreamRecord[]): Promise<void> {
    const db = await getReadyDatabase();
    await serialOperation(db,async()=>{
    const existing = await readDreams(db);
    const dreams = records.map(refreshSavedReading);
    await VaultEchoService.invalidate();
    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM dream_connections');
      await db.runAsync('DELETE FROM dreams');
      for (const dream of dreams) {
        await db.runAsync(
          `INSERT INTO dreams(
            id, title, content, dream_date, created_at, updated_at, is_lucid, audio_uri,
            analysis_json, position_x, position_y, position_z, cluster_id, is_pinned, is_favourite
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            dream.id, dream.title, dream.content, dream.dreamDate, dream.createdAt, dream.updatedAt,
            dream.isLucid ? 1 : 0, dream.audioUri ?? null, JSON.stringify(dream.analysis),
            dream.position.x, dream.position.y, dream.position.z, dream.clusterId,
            dream.isPinned ? 1 : 0, dream.isFavourite ? 1 : 0,
          ],
        );
      }
      await writeGraph(db, dreams);
      verifyVaultIdentities(dreams,await readDreams(db));
    });
    await captureVault(db);
    const retainedAudio = new Set(dreams.map((dream) => dream.audioUri).filter((uri): uri is string => Boolean(uri)));
    await Promise.all(existing.filter((dream) => dream.audioUri && !retainedAudio.has(dream.audioUri)).map((dream) => deleteLocalAudio(dream.audioUri)));
    });
  },
};
