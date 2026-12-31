import test from 'node:test';
import assert from 'node:assert/strict';
import {runChecks} from './native-qa-runner.ts';
const yes=async()=>true;
const run=async(checks,controller=new AbortController(),limit=1000)=>{
 const states=[];
 await runChecks(checks,controller.signal,state=>states.push(state),limit);
 return states.at(-1);
};
test('progress precedes work and timers can run',async()=>{
 let yielded=false;
 const job=run([['one',async()=>yielded]]);
 setTimeout(()=>{yielded=true;},0);
 assert.equal((await job).label,'All checks passed');
});
test('abort before work and restart',async()=>{
 let called=false;
 const c=new AbortController();
 const job=run([['one',async()=>{called=true;return true;}]],c);
 c.abort();
 assert.equal((await job).label,'Stopped');
 assert.equal(called,false);
 assert.equal((await run([['one',yes]])).results.length,1);
});
test('no concurrent run and no subsequent probe after stopping',async()=>{
 let release;
 const c=new AbortController();
 let started;
 const entered=new Promise(resolve=>{started=resolve;});
 let next=false;
 const job=run([['one',()=>new Promise(resolve=>{release=resolve;started();})],['two',async()=>{next=true;return true;}]],c);
 await entered;
 c.abort();
 assert.match((await run([['duplicate',yes]])).label,/finishing/);
 release(true);
 assert.equal((await job).results.length,0);
 assert.equal(next,false);
});
test('hung probe is bounded and late completion cannot publish',async()=>{
 let release;
 const states=[];
 await runChecks([['one',()=>new Promise(resolve=>{release=resolve;})],['two',yes]],new AbortController().signal,state=>states.push(state),25);
 const last=states.at(-1);
 assert.equal(last.busy,false);
 assert.match(last.label,/timed out/);
 assert.equal(last.results.length,1);
 assert.equal(last.results[0].ok,false);
 release(true);
 await Promise.resolve();
 assert.equal(states.at(-1),last);
 assert.equal((await run([['retry',yes]])).results[0].ok,true);
});
test('exceptions are failures without exposing payloads',async()=>{
 const state=await run([['bad',async()=>{throw Error('sensitive');}],['good',yes]]);
 assert.deepEqual(state.results.map(r=>r.ok),[false,true]);
 assert.ok(!JSON.stringify(state).includes('sensitive'));
});
