import type { ConnectionReason } from '../models.js';

export type RequestedMapQuality = 'auto' | 'high' | 'balanced' | 'battery';
export type EffectiveMapQuality = Exclude<RequestedMapQuality, 'auto'>;

export interface MapRenderProfile {
  effectiveQuality: EffectiveMapQuality;
  starCount: number;
  dprMin: number;
  dprMax: number;
  antialias: boolean;
  nebulaOctaves: number;
  nebulaWidthSegments: number;
  nebulaHeightSegments: number;
  maxAnimatedPulses: number;
}

function effectiveQuality(requested: RequestedMapQuality, nodeCount: number): EffectiveMapQuality {
  if (requested !== 'auto') return requested;
  if (nodeCount <= 36) return 'high';
  if (nodeCount <= 180) return 'balanced';
  return 'battery';
}

export function mapRenderProfile(requested: RequestedMapQuality, nodeCount: number): MapRenderProfile {
  const quality = effectiveQuality(requested, Math.max(0, nodeCount));
  if (quality === 'high') {
    return {
      effectiveQuality: quality,
      starCount: 960,
      dprMin: 1,
      dprMax: 2,
      antialias: true,
      nebulaOctaves: 4,
      nebulaWidthSegments: 48,
      nebulaHeightSegments: 32,
      maxAnimatedPulses: 16,
    };
  }
  if (quality === 'balanced') {
    return {
      effectiveQuality: quality,
      starCount: 620,
      dprMin: 0.9,
      dprMax: 1.5,
      antialias: true,
      nebulaOctaves: 3,
      nebulaWidthSegments: 36,
      nebulaHeightSegments: 24,
      maxAnimatedPulses: 10,
    };
  }
  return {
    effectiveQuality: quality,
    starCount: 300,
    dprMin: 0.75,
    dprMax: 1,
    antialias: false,
    nebulaOctaves: 1,
    nebulaWidthSegments: 24,
    nebulaHeightSegments: 16,
    maxAnimatedPulses: 5,
  };
}

export function connectionColourForReasons(reasons: readonly ConnectionReason[]): string {
  if (reasons.includes('lucid-echo')) return '#FFD96A';
  if (reasons.includes('shared-symbol')) return '#B68CFF';
  if (reasons.includes('emotion')) return '#FF8DA6';
  if (reasons.includes('theme')) return '#6FFFE0';
  if (reasons.includes('language')) return '#7DB9FF';
  return '#9A83FF';
}
