import test from 'node:test';
import assert from 'node:assert/strict';
import { analyseDream } from '../.core-build/src/core/analysis/deterministicAnalyzer.js';

const dream = {
  title: 'The Neon River That Knew My Name',
  content: 'I stood beside a glowing neon river and crossed a broken bridge. Shadows moved under the water. The river called my name and I floated above it, afraid but filled with awe and strange calm.',
  dreamDate: '2026-08-06',
  isLucid: false,
  audioUri: null,
};

test('local oracle extracts stable symbols and a normalised vector', () => {
  const result = analyseDream(dream, new Date('2026-08-06T00:00:00.000Z'));
  const symbols = result.symbols.map((symbol) => symbol.canonical);
  assert.ok(symbols.includes('water'));
  assert.ok(symbols.includes('bridge'));
  assert.ok(symbols.includes('shadow'));
  assert.ok(symbols.includes('name'));
  assert.equal(result.featureVector.values.length, 128);
  const norm = Math.sqrt(result.featureVector.values.reduce((sum, value) => sum + value * value, 0));
  assert.ok(Math.abs(norm - 1) < 0.001);
  assert.match(result.disclaimer, /symbolic reflection, not diagnosis/i);
  assert.equal(result.source, 'local-oracle-v1');
});

test('analysis is deterministic when time is controlled', () => {
  const now = new Date('2026-08-06T00:00:00.000Z');
  assert.deepEqual(analyseDream(dream, now), analyseDream(dream, now));
});


test('neutral language does not fabricate emotional evidence', () => {
  const result = analyseDream({
    title: 'A Plain Workshop',
    content: 'I placed three wooden blocks on a table, opened a drawer, wrote a number on paper, and closed the window.',
    dreamDate: '2026-08-07',
    isLucid: false,
    audioUri: null,
  }, new Date('2026-08-07T00:00:00.000Z'));

  assert.deepEqual(result.emotions, []);
  assert.equal(result.emotionalIntensity, 0);
  assert.equal(result.valence, 0);
  assert.equal(result.arousal, 0);
  assert.equal(result.engineVersion, 'local-oracle-1.2.10');
});

test('oracle recognises a broader real-world dream symbol vocabulary', () => {
  const result = analyseDream({
    title: 'Keys beneath the mountain storm',
    content: 'A key was buried beneath a tree in a forest. I climbed a mountain as a storm rolled in, then entered a cave and found a tunnel beside an old road. An elevator opened onto a school where my teeth fell out beside a clock and money covered the floor.',
    dreamDate: '2026-08-08',
    isLucid: false,
    audioUri: null,
  }, new Date('2026-08-08T00:00:00.000Z'));

  const symbols = new Set(result.symbols.map((symbol) => symbol.canonical));
  for (const expected of ['key', 'tree', 'forest', 'mountain', 'storm', 'cave', 'tunnel', 'road', 'elevator', 'school', 'teeth', 'time', 'money']) {
    assert.ok(symbols.has(expected), `expected symbol ${expected}`);
  }
});

test('oracle interpretation explains the measured theme role of multiple detected symbols', () => {
  const result = analyseDream({
    title: 'The key under the tree',
    content: 'I found a key under a huge tree. Its roots wrapped around a locked gate while I wondered whether to open it.',
    dreamDate: '2026-08-09',
    isLucid: false,
    audioUri: null,
  }, new Date('2026-08-09T00:00:00.000Z'));

  assert.match(result.interpretation, /tree[\s\S]*(growth|lineage)/i);
  assert.match(result.interpretation, /for you|if that fits/i);
  assert.ok(result.symbols.some(s => s.canonical === 'key'));
});

test('sparse recall preserves a waking impression without inventing a scene', () => {
  const content = "I cannot recall the story. I woke up feeling eerie.";
  const r = analyseDream({ ...dream, content });
  assert.match(r.summary, /hazy.*eerie/i);
  assert.doesNotMatch(r.summary, /I cannot recall/);
  assert.deepEqual(r.symbols, []);
  assert.match(r.reflectionPrompts[0], /eerie/);
});

test('a confrontation takes precedence over furniture and keeps lucidity and waking distinct', () => {
  const content = 'A puppet looked possessed on a bed. I fought the puppet with a sword. I knew I was dreaming just before I woke, my hands still moving.';
  const r = analyseDream({ ...dream, content, isLucid: true });
  assert.equal(r.symbols[0].canonical, 'confrontation');
  assert.ok(!r.symbols.some(s => s.canonical === 'bedroom'));
  assert.match(r.summary, /confrontation involving a sword/);
  assert.match(r.summary, /movement around waking/);
  assert.match(r.summary, /final moments/);
  assert.ok(r.summary.length < 240);
});

test('mentioning real life alone does not imply moving in sleep', () => {
  const r = analyseDream({ ...dream, content: 'I opened a door in a house I knew in real life. Then I woke.' });
  assert.doesNotMatch(r.summary, /movement around waking/);
});

test('upgrading an older local entry preserves its identity and flags, and is idempotent', async () => {
  const { refreshSavedReading } = await import('../.core-build/src/core/analysis/refreshSavedReading.js');
  const original = { ...dream, id: 'synthetic-a', isPinned: true, isFavourite: true, createdAt: '2026-08-01T00:00:00.000Z', updatedAt: '2026-08-06T10:00:00.000Z', analysis: { ...analyseDream(dream), summary: dream.content, engineVersion: 'local-oracle-1.0.0' }, clusterId: 'old', position: { x: 1, y: 2, z: 3 } };
  const refreshed = refreshSavedReading(original);
  assert.notEqual(refreshed.analysis.summary, original.content);
  assert.equal(refreshed.clusterId, refreshed.analysis.themes[0].label);
  for (const key of ['id', 'createdAt', 'updatedAt', 'isPinned', 'isFavourite', 'content', 'audioUri']) assert.equal(refreshed[key], original[key]);
  assert.equal(refreshSavedReading(refreshed), refreshed);
});

test('short scene and waking feeling become a recap rather than two copied sentences', () => {
  const content = 'I climbed a ladder and found a clock spinning on its side. I woke feeling curious.';
  const { summary } = analyseDream({ ...dream, content });
  for (const detail of ['ladder', 'clock', 'curious']) assert.ok(summary.includes(detail));
  for (const sentence of content.split('.').filter(Boolean)) assert.ok(!summary.includes(sentence.trim()));
});

test('a long entry has a bounded summary with only brief quotations', () => {
  const content = [
    'I walked beside the river with my shoes in my hand as the light fell across the stones.',
    'A small boat appeared upstream and a drum began to sound from somewhere on the bank.',
    'When I reached the bridge its boards lifted from the water as if someone had pulled on them.',
    'I waited there for a little while before crossing and woke up wondering where the track would lead.',
  ].join(' ');
  const { summary } = analyseDream({ ...dream, content });
  assert.ok(summary.split(/\s+/).length < content.split(/\s+/).length / 2);
  assert.ok([...summary.matchAll(/“([^”]*)”/g)].every(m => m[1].split(/\s+/).length <= 12));
});

test('explicit peaceful feeling is recognised without requiring repeated words',()=>{
 const r=analyseDream({...dream,content:'I walked beside the ocean and felt peaceful as I watched the waves.'});
 assert.equal(r.dominantMood,'calm');assert.ok(r.emotions.some(e=>e.key==='calm'));assert.ok(r.symbols.some(s=>s.canonical==='water'&&s.evidence.includes('waves')));
});
test('straightforward negation does not fabricate fear or sadness',()=>{
 const r=analyseDream({...dream,content:"I was not afraid. I wasn't really scared and I never felt sad. I felt relieved."});
 assert.ok(!r.emotions.some(e=>e.key==='fear'||e.key==='grief'));assert.ok(r.emotions.some(e=>e.key==='calm'));
 const contrast=analyseDream({...dream,content:'I was not afraid at first, but then I felt terrified.'});assert.ok(contrast.emotions.some(e=>e.key==='fear'));
});

test('explicit emotional changes are grounded in the order of first-person descriptions',()=>{
 const r=analyseDream({...dream,content:'I felt terrified as I crossed a bridge. I reached the riverbank and I felt relieved.'});
 assert.match(r.interpretation,/terrified[\s\S]*later[\s\S]*relieved/);
 assert.ok(r.reflectionPrompts.some(p=>p.includes('terrified')&&p.includes('relieved')));
 const n=analyseDream({...dream,content:'She felt terrified. I felt relieved. I felt not afraid.'});
 assert.doesNotMatch(n.interpretation,/explicitly describe feeling/);
});
test('shared symbol themes are presented as possibilities rather than fixed meaning',()=>{
 const r=analyseDream({...dream,content:'I crossed a bridge and opened a door.'});
 assert.match(r.interpretation,/both[\s\S]*bridge[\s\S]*door|both[\s\S]*door[\s\S]*bridge/i);
 assert.match(r.interpretation,/own associations/);
});

test('adjacent feeling clauses do not swallow the next first-person cue',async()=>{
 const {explicitFeelingShift}=await import('../.core-build/src/core/analysis/reading.js');
 assert.deepEqual(explicitFeelingShift('I felt calm then I felt afraid'),{from:'calm',to:'afraid'});
 assert.equal(explicitFeelingShift('I felt calm then I felt very calm'),null);
});

test('agency reflection is anchored to an explicitly described choice or limitation',()=>{
 const r=analyseDream({...dream,content:'I stood near a bridge. I chose to cross the river. I watched the water.'});assert.match(r.interpretation,/chose to cross the river/);assert.ok(r.reflectionPrompts.some(p=>p.includes('options seemed available')));
 const n=analyseDream({...dream,content:'She chose to cross the river. I stood beside a tree.'});assert.doesNotMatch(n.interpretation,/specific moment to revisit through the lens of choice/);
});

test('waking impressions require explicit first-person feeling rather than nearby mood words',async()=>{
 const {wakingImpression}=await import('../.core-build/src/core/analysis/reading.js');
 assert.equal(wakingImpression('I woke feeling curious.'),'curious');
 assert.equal(wakingImpression('On waking, I felt very relieved.'),'relieved');
 assert.equal(wakingImpression('I woke up feeling not sad.'),undefined);
 assert.equal(wakingImpression('I woke up. She felt terrified.'),undefined);
 assert.equal(wakingImpression('She woke up feeling terrified.'),undefined);
 assert.equal(wakingImpression('I woke up and saw a peaceful garden.'),undefined);
 const r=analyseDream({...dream,content:'I climbed a ladder and found a clock. I woke feeling curious.'});
 assert.match(r.interpretation,/lingering impression/);
 assert.match(r.reflectionPrompts[0],/dream itself, to waking, or both/);
});

test('expectation contrasts reflect explicitly stated first-person wording',async()=>{
 const {expectationContrast}=await import('../.core-build/src/core/analysis/reading.js');
 assert.deepEqual(expectationContrast('I expected the door to open, but it stayed shut.'),{expected:'the door to open',contrast:'it stayed shut'});
 assert.equal(expectationContrast('She expected the door to open, but it stayed shut.'),null);
 assert.equal(expectationContrast('I saw a door, but it stayed shut.'),null);
 const r=analyseDream({...dream,content:'I expected the door to open, but it stayed shut.'});
 assert.match(r.interpretation,/expectation.*door to open.*contrast.*it stayed shut/);
 assert.ok(r.reflectionPrompts.some(p=>p.includes('What changed between')));
});

test('a hypothetical feeling is not treated as the start of an explicit emotional shift',async()=>{
 const {explicitFeelingShift}=await import('../.core-build/src/core/analysis/reading.js');
 assert.equal(explicitFeelingShift('I wondered if I felt terrified. I felt relieved.'),null);
 assert.deepEqual(explicitFeelingShift('I felt terrified. Later I felt relieved.'),{from:'terrified',to:'relieved'});
});
