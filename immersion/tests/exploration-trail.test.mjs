import test from 'node:test';
import assert from 'node:assert/strict';
import {appendTrail,previousTrailDream,unseenNeighbour} from '../.core-build/src/core/map/explorationTrail.js';
import {matchesDreamQuery} from '../.core-build/src/core/map/dreamSearch.js';
import {orbAppearance} from '../.core-build/src/core/map/orbAppearance.js';
test('journey trail is bounded, ignores adjacent duplicates and skips missing nodes',()=>{
 let trail=[];for(const id of ['a','b','b','c','d'])trail=appendTrail(trail,id,3);
 assert.deepEqual(trail,['b','c','d']);
 assert.equal(previousTrailDream(trail,'d',new Set(['b','d'])),'b');
 assert.equal(previousTrailDream(trail,'d',new Set(['d'])),null);
 assert.equal(unseenNeighbour([{id:'b'},{id:'e'}],trail,'d').id,'e');
 assert.equal(unseenNeighbour([{id:'b'}],trail,'d').id,'b');
});
test('search handles Māori macrons, exact dates, mood, symbols, phrases and stable form',()=>{
 const dream={id:'a',title:'Tākaka river',content:'A silver bridge',dreamDate:'2026-03-01',analysis:{summary:'A quiet scene',symbols:[{label:'Water'}],themes:[{label:'Change'}],emotions:[{key:'calm'}],dominantMood:'calm'}};
 assert.ok(matchesDreamQuery(dream,'takaka "silver bridge" mood:calm symbol:water'));
 assert.ok(matchesDreamQuery(dream,'after:2026-02-01 before:2026-04-01'));
 assert.ok(matchesDreamQuery(dream,'form:'+orbAppearance('a').family));
 assert.ok(matchesDreamQuery(dream,'date:2026-03'));
 assert.ok(!matchesDreamQuery(dream,'mood:fear'));
 assert.ok(!matchesDreamQuery(dream,'before:2026-03-01'));
 assert.ok(!matchesDreamQuery(dream,'symbol:door'));
});
