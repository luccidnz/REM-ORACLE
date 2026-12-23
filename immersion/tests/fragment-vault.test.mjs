import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createFragment, encodeFragmentBackup, decodeFragmentBackup, planFragmentMerge } from '../.core-build/src/core/consciousness/fragments.js';
import { FragmentRepository } from '../.core-build/src/core/consciousness/fragmentRepository.js';

const date='2026-12-09T08:00:00.000Z';
const a=createFragment('a','Tākaka',date);
const b=createFragment('b','🌊',date);
const c=createFragment('c','Blue door',date);
function adapter(db,{failOnId=null}={}){
  return {
    async execAsync(sql){db.exec(sql);},
    async runAsync(sql,params){if(params[0]===failOnId)throw Error('simulated storage write failure');return db.prepare(sql).run(...params);},
    async getAllAsync(sql){return db.prepare(sql).all();},
    async withTransactionAsync(task){db.exec('BEGIN IMMEDIATE');try{await task();db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}}
  };
}
test('fragment backup retains one-word and Unicode memories with exact identity and time',()=>{
  assert.deepEqual(decodeFragmentBackup(encodeFragmentBackup([a,b,c])),[a,b,c]);
  assert.throws(()=>createFragment('bad id','rain',date));
  assert.throws(()=>createFragment('x',' ',date));
  assert.throws(()=>createFragment('x','rain','2026-02-30T00:00:00.000Z'));
  assert.throws(()=>encodeFragmentBackup([a,a]),/Duplicate/);
  assert.throws(()=>decodeFragmentBackup('{"kind":"rem-oracle.fragments","version":2,"fragments":[]}'),/Unsupported/);
  assert.throws(()=>decodeFragmentBackup(JSON.stringify({kind:'rem-oracle.fragments',version:1,fragments:[{...a,text:'  rain  '}]})),/non-canonical/);
});
test('merge rejects conflicting IDs instead of replacing local memories',()=>{
  assert.deepEqual(planFragmentMerge([a],[a,b]),{insert:[b],unchanged:1});
  assert.throws(()=>planFragmentMerge([a],[b,{...a,text:'changed'}]),/conflict/);
});
test('real SQLite file survives close/reopen and additive migration never changes dream records',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'rem-fragments-'));let db;
  try{
    const path=join(dir,'fictional.sqlite');
    db=new DatabaseSync(path);
    db.exec("CREATE TABLE dreams(id TEXT PRIMARY KEY, content TEXT); INSERT INTO dreams VALUES ('existing','fictional original narrative')");
    let store=new FragmentRepository(adapter(db));
    await assert.rejects(store.list(),/no such table/);
    await store.initialize();await store.initialize();
    await store.save(a);await store.save(b);await store.save(a);
    const backup=await store.exportBackup();
    db.close();db=undefined;
    db=new DatabaseSync(path);store=new FragmentRepository(adapter(db));
    assert.deepEqual(await store.list(),[a,b]);
    assert.deepEqual(await store.restoreBackup(backup),{inserted:0,unchanged:2});
    assert.deepEqual(await store.restoreBackup(encodeFragmentBackup([b,c])),{inserted:1,unchanged:1});
    assert.deepEqual(await store.list(),[a,b,c]);
    assert.equal(db.prepare('SELECT content FROM dreams WHERE id=?').get('existing').content,'fictional original narrative');
    await assert.rejects(store.restoreBackup(encodeFragmentBackup([{...a,text:'different'},createFragment('d','new',date)])),/conflict/);
    assert.deepEqual(await store.list(),[a,b,c]);
  }finally{db?.close();rmSync(dir,{recursive:true,force:true});}
});
test('failed restore rolls back every inserted fragment; existing dreams and fragments remain',async()=>{
  const db=new DatabaseSync(':memory:');
  try{
    const store=new FragmentRepository(adapter(db,{failOnId:'c'}));
    await store.initialize();await store.save(a);
    await assert.rejects(store.restoreBackup(encodeFragmentBackup([b,c])),/simulated storage write failure/);
    assert.deepEqual(await store.list(),[a]);
    await store.save(b);assert.deepEqual(await store.list(),[a,b]);
  }finally{db.close();}
});
test('concurrent fragment operations using one adapter are serialized',async()=>{
  const db=new DatabaseSync(':memory:');
  try{
    const sql=adapter(db);const first=new FragmentRepository(sql);const second=new FragmentRepository(sql);
    await first.initialize();
    await Promise.all([first.save(a),second.save(b),first.save(c),second.save(a)]);
    assert.deepEqual(await first.list(),[a,b,c]);
  }finally{db.close();}
});
