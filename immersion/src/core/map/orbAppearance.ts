import { hashString } from '../../utils/hash.js';

// These pairs are indexed by saved dream ID. Keep their order stable so an
// existing orb keeps its colours across edits, backups and oracle revisions.
const gemstones = [
  ['#8E5BD9', '#E6AEFF'],
  ['#CE4494', '#FFB6DD'],
  ['#D25154', '#FFD8AC'],
  ['#D57936', '#FFE7A5'],
  ['#BB9536', '#FFF6B4'],
  ['#78A74F', '#E2FFC4'],
  ['#3CA779', '#B7FFDC'],
  ['#209CA5', '#ACFFFF'],
  ['#377EB7', '#AEECFF'],
  ['#5866C5', '#C9CBFF'],
  ['#A45F9B', '#FFCEE8'],
  ['#768AA9', '#E4F5FF'],
] as const;

export const orbSurfaces = ['banded', 'veined', 'faceted', 'cratered'] as const;

export function orbAppearance(id: string) {
  const bits = hashString(id);
  const [primary, glow] = gemstones[(bits >>> 16) % gemstones.length]!;
  const surfaceIndex = (bits >>> 9) % orbSurfaces.length;
  return {
    primary,
    glow,
    surface: orbSurfaces[surfaceIndex]!,
    surfaceIndex,
    // Keep the markings broad enough to read at the map's resting distance.
    phase: ((bits & 255) / 256) * Math.PI * 2,
    tilt: (((bits >>> 24) / 255) - 0.5) * 0.95,
  };
}
