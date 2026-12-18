import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { mapRenderProfile, connectionColourForReasons } from '../.core-build/src/core/map/renderPolicy.js';

test('auto quality scales down gracefully as the dream universe grows', () => {
  assert.equal(mapRenderProfile('auto', 24).effectiveQuality, 'high');
  assert.equal(mapRenderProfile('auto', 100).effectiveQuality, 'balanced');
  assert.equal(mapRenderProfile('auto', 500).effectiveQuality, 'battery');
  assert.ok(mapRenderProfile('auto', 500).starCount < mapRenderProfile('auto', 24).starCount);
  assert.ok(mapRenderProfile('auto', 500).nebulaOctaves < mapRenderProfile('auto', 24).nebulaOctaves);
});

test('explicit map quality is honoured regardless of vault size', () => {
  assert.equal(mapRenderProfile('high', 1000).effectiveQuality, 'high');
  assert.equal(mapRenderProfile('battery', 1).effectiveQuality, 'battery');
  assert.equal(mapRenderProfile('battery', 50).nebulaOctaves, 1,'battery excludes the Liminal Veil shader branch');
  assert.equal(mapRenderProfile('auto', 500).nebulaOctaves, 1);
  assert.ok(mapRenderProfile('balanced',50).nebulaOctaves>1);
});

test('relationship reasons have a stable semantic colour language', () => {
  assert.equal(connectionColourForReasons(['lucid-echo']), '#FFD96A');
  assert.equal(connectionColourForReasons(['shared-symbol']), '#B68CFF');
  assert.equal(connectionColourForReasons(['emotion']), '#FF8DA6');
  assert.equal(connectionColourForReasons(['theme']), '#6FFFE0');
  assert.equal(connectionColourForReasons(['language']), '#7DB9FF');
  assert.equal(connectionColourForReasons([]), '#9A83FF');
  assert.equal(connectionColourForReasons(['language', 'shared-symbol']), '#B68CFF');
});


test('cinematic renderer consumes the adaptive render profile without extra line draw calls', () => {
  const cinematic = readSource('src/components/map/CinematicDreamMap.tsx');
  const nebula = readSource('src/components/map/NebulaDome.tsx');
  const connections = readSource('src/components/map/ConnectionField.tsx');
  assert.match(cinematic, /mapRenderProfile/);
  assert.match(cinematic, /maxAnimatedPulses/);
  assert.match(nebula, /nebulaOctaves/);
  assert.match(connections, /vertexColors/);
  assert.match(connections, /connectionColourForReasons/);
});

function readSource(path) {
  return fs.readFileSync(path, 'utf8');
}
