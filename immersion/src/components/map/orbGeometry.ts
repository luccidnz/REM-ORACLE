import { BufferGeometry, Float32BufferAttribute } from 'three';
import { orbStripCount, sampleOrbStrip } from '@/core/map/orbForm';
import type { OrbAppearance } from '@/core/map/orbAppearance';

import type { EffectiveMapQuality } from '@/core/map/renderPolicy';

export function createOrbGeometry(appearance: OrbAppearance, quality: EffectiveMapQuality) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const sheets: number[] = [];
  const indices: number[] = [];
  const lengthSteps = quality === 'battery' ? 14 : quality === 'balanced' ? 22 : 34;
  const widthSteps = quality === 'high' ? 6 : 4;
  for (let strip = 0; strip < orbStripCount(appearance); strip++) {
    const base = positions.length / 3;
    for (let i = 0; i <= lengthSteps; i++) {
      for (let j = 0; j <= widthSteps; j++) {
        const t = i / lengthSteps, across = j / widthSteps;
        positions.push(...sampleOrbStrip(appearance, strip, t, 2 * across - 1));
        uvs.push(t, across);
        sheets.push(strip);
        if (i === lengthSteps || j === widthSteps) continue;
        const l = base + i * (widthSteps + 1) + j;
        const r = l + widthSteps + 1;
        indices.push(l, r, l + 1, r, r + 1, l + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('sheet', new Float32BufferAttribute(sheets, 1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
