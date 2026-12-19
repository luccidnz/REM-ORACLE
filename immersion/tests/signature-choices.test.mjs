import test from 'node:test';
import assert from 'node:assert/strict';
import {compileDreamQuery,signatureChoices,selectDreamForm,selectDreamHue} from '../.core-build/src/core/map/dreamSearch.js';
import {orbFamilies,orbPaletteNames,orbAppearance} from '../.core-build/src/core/map/orbAppearance.js';

const dreams=Array.from({length:160},(_,i)=>({id:'choice-'+i,title:i%3?'moon lake':'sun',content:'',dreamDate:'2026-01-02',analysis:{symbols:[],themes:[],summary:''}}));
const scope=q=>dreams.slice(12,100).filter(compileDreamQuery(q));
test('signature forecasts match every actual replacement in a restricted search',()=>{
 for(const q of ['', 'title:"moon lake" -form:rift hue:blue', 'FORM:veil hue:jade','form:veil form:rift','hue:rose hue:blue','hue:unknown','"form:rift" -hue:teal']){
  let calls=0;
  const s=signatureChoices(q,b=>{calls++;return scope(b)});
  assert.equal(calls,1);
  assert.equal(s.total,scope(q).length);
  assert.equal(s.anyForm,scope(selectDreamForm(q,null)).length);
  assert.equal(s.anyHue,scope(selectDreamHue(q,null)).length);
  for(const f of orbFamilies){
   const hits=scope(selectDreamForm(q,f));
   assert.equal(s.formCounts.get(f)??0,hits.length);
   assert.equal(s.examples.get(f),hits[0]?.id);
   if(hits.length)assert.equal(orbAppearance(hits[0].id).family,f);
  }
  for(const [h] of orbPaletteNames)assert.equal(s.hueCounts.get(h)??0,scope(selectDreamHue(q,h)).length);
 }
});
test('clear only editable signature choices, preserving phrases, negatives and unknown tokens',()=>{
 const s=signatureChoices('title:"moon lake" -form:rift FORM:veil hue:rose hue:unknown',()=>[]);
 assert.equal(s.base,'title:"moon lake" -form:rift hue:unknown');
 assert.equal(s.examples.size,0);
 assert.equal(s.total,0);
 assert.equal(s.active,true);
 assert.equal(signatureChoices('title:"unfinished',()=>assert.fail()),null);
});

import {atlasSignatureOrder,filterAtlasDreams} from '../.core-build/src/core/map/atlasDiscovery.js';
test('gallery examples respect linked scope and the displayed palette order',()=>{
 const linked=new Map(dreams.slice(40,100).map((d,i)=>[d.id,i]));
 const gallery=q=>atlasSignatureOrder(filterAtlasDreams(dreams,q,'linked',linked));
 const stats=signatureChoices('form:rift',gallery);
 assert.equal(stats.anyForm,linked.size);
 for(const family of orbFamilies){
  const matches=gallery('form:'+family);
  assert.equal(stats.examples.get(family),matches[0]?.id);
  assert.equal(stats.formCounts.get(family)??0,matches.length);
 }
});
