import test from 'node:test';
import assert from 'node:assert/strict';
import {appendTrail,previousTrailDream,unseenNeighbour,rememberVisit,unvisitedPool} from '../.core-build/src/core/map/explorationTrail.js';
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

test('retrace does not erase independently tracked visited memories',()=>{
 let visited=[];for(const id of ['a','b','c','b'])visited=rememberVisit(visited,id);
 assert.deepEqual(visited,['a','b','c']);
 assert.deepEqual(unvisitedPool([{id:'a'},{id:'d'}],visited),[{id:'d'}]);
 assert.deepEqual(unvisitedPool([{id:'a'}],visited),[{id:'a'}]);
});
test('structured search supports exclusions and evidence without accepting invalid dates',()=>{
 const d={id:'a',title:'A river',content:'The silver moon',dreamDate:'2026-03-01',analysis:{summary:'A scene',symbols:[{label:'Water',canonical:'water',evidence:['river']}],themes:[],emotions:[{key:'calm'}]}};
 assert.ok(matchesDreamQuery(d,'symbol:river -mood:fear'));
 assert.ok(!matchesDreamQuery(d,'-symbol:water'));
 assert.ok(!matchesDreamQuery(d,'before:2026-02-30'));
 assert.ok(!matchesDreamQuery(d,'mood:'));
});

test('exact canonical filters avoid substring collisions',()=>{const d={id:'a',title:'waterfall',content:'water',dreamDate:'2026-03-01',analysis:{summary:'',symbols:[{label:'Waterfall',canonical:'waterfall'}],themes:[{label:'Change',key:'change'}]}};assert.ok(matchesDreamQuery(d,'symbol:water'));assert.ok(!matchesDreamQuery(d,'symbolid:water'));assert.ok(matchesDreamQuery(d,'symbolid:waterfall themeid:change'));});

test('journey progress counts unique permitted dreams and excludes out-of-view visits',async()=>{
 const {journeyProgress}=await import('../.core-build/src/core/map/explorationTrail.js');
 assert.deepEqual(journeyProgress([{id:'a'},{id:'b'},{id:'a'}],['a','outside','a']),{total:2,explored:1,remaining:1});
 assert.deepEqual(journeyProgress([{id:'a'}],[]),{total:1,explored:0,remaining:1});
 assert.deepEqual(journeyProgress([],['a']),{total:0,explored:0,remaining:0});
});

test('quick filters toggle exact tokens without changing quoted searches or unrelated exclusions',async()=>{
 const {toggleQueryToken,queryHasToken}=await import('../.core-build/src/core/map/dreamSearch.js');
 const input='title:"blue moon" -mood:fear';
 const added=toggleQueryToken(input,'is:lucid');
 assert.equal(added,input+' is:lucid');
 assert.ok(queryHasToken(added,'is:lucid'));
 assert.equal(toggleQueryToken(added,'is:lucid'),input);
 assert.equal(toggleQueryToken('IS:LUCID '+input,'is:lucid'),input);
 assert.equal(toggleQueryToken(input,'unknown:value'),input);
 assert.ok(!queryHasToken('text:"is:lucid"','is:lucid'));
 assert.equal(toggleQueryToken('is:lucid title:"unfinished','is:lucid'),'is:lucid title:"unfinished');
});
