import test from 'node:test';
import assert from 'node:assert/strict';
import { orbAppearance } from '../.core-build/src/core/map/orbAppearance.js';

test('orb identity survives reloads, ordering and reanalysis with only the vault ID', () => {
  const ids = Array.from({ length: 120 }, (_, index) => `example-orb-${index}`);
  const first = new Map(ids.map(id => [id, orbAppearance(id)]));
  for (const id of ids.reverse()) assert.deepEqual(orbAppearance(id), first.get(id));
  const appearances = [...first.values()];
  assert.equal(new Set(appearances.map(item => item.surface)).size, 4);
  assert.equal(new Set(appearances.map(item => item.primary)).size, 12);
  assert.equal(new Set(appearances.map(item => JSON.stringify(item))).size, ids.length);
});
