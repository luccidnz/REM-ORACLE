import test from 'node:test';
import assert from 'node:assert/strict';
import {sleepEnvelope,SLEEP_TIMERS,SLEEP_FADE_IN_MS,SLEEP_FADE_OUT_MS} from '../.core-build/src/core/map/sleepSoundscape.js';
test('signature sleep fades smoothly and respects independent gain',()=>{
 const start=1000,end=start+15*60000;
 assert.equal(sleepEnvelope(.16,start,end,start).gain,0);
 assert.equal(sleepEnvelope(.16,start,end,start+SLEEP_FADE_IN_MS).gain,.16);
 assert.equal(sleepEnvelope(.16,start,end,end-SLEEP_FADE_OUT_MS).gain,.16);
 assert.equal(sleepEnvelope(.16,start,end,end-SLEEP_FADE_OUT_MS/2).gain,.08);
 assert.deepEqual(sleepEnvelope(.16,start,end,end),{gain:0,expired:true});
 assert.deepEqual(sleepEnvelope(.16,start,end,end+60000),{gain:0,expired:true});
 assert.equal(sleepEnvelope(1,start,null,start+1e6).gain,.28);
 assert.equal(sleepEnvelope(NaN,start,null,start+1e6).gain,0);
 assert.deepEqual(SLEEP_TIMERS,[15,30,45,60,0]);
});
