import test from 'node:test';
import assert from 'node:assert/strict';
import {analyseDream} from '../.core-build/src/core/analysis/deterministicAnalyzer.js';
import {readingPresentation} from '../.core-build/src/core/analysis/readingPresentation.js';
import {dreamNarrative} from '../.core-build/src/core/analysis/dreamNarrative.js';
import {contextualReflections} from '../.core-build/src/core/analysis/contextualCues.js';
const d={id:'fictional-1',title:'Synthetic',content:'My friend appeared worried. I felt uneasy. I awoke feeling calm.',dreamDate:'2026-01-01',createdAt:'2026-01-01T00:00:00Z',isLucid:false,audioUri:null};
test('older readings can be refreshed for display without modifying the stored object',()=>{
 const saved={...d,analysis:{...analyseDream(d),engineVersion:'local-oracle-1.2.4',summary:'old summary'}};
 const before=structuredClone(saved);const r=readingPresentation(saved);
 assert.equal(r.recomputed,true);assert.notEqual(r.analysis.summary,'old summary');assert.deepEqual(saved,before);
 const future={...saved,analysis:{...saved.analysis,engineVersion:'local-oracle-2.0.0'}};
 assert.equal(readingPresentation(future).analysis,future.analysis);
});
test('reported first-person feelings and observed affect remain distinct',()=>{
 const n=dreamNarrative(d.content);assert.deepEqual(n.distinct,['uneasy','calm']);assert.deepEqual(n.waking,['calm']);
 const c=contextualReflections(d.content);assert.match(c.symbolic[0],/someone else appearing worried/);assert.match(c.symbolic[0],/not necessarily your own emotion/);
 assert.equal(contextualReflections('I felt worried.').symbolic.length,0);
});

test('previous candidate version refreshes for display only',()=>{
 const saved={...d,analysis:{...analyseDream(d),engineVersion:'local-oracle-1.2.5'}};
 const before=structuredClone(saved);
 assert.equal(readingPresentation(saved).recomputed,true);
 assert.deepEqual(saved,before);
});
