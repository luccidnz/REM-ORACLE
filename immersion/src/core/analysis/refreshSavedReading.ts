import type { DreamRecord } from '../models.js';
import { deriveClusterId } from '../map/layout.js';
import { analyseDream } from './deterministicAnalyzer.js';

export function refreshSavedReading(dream: DreamRecord): DreamRecord {
  if (dream.analysis.source !== 'local-oracle-v1') return dream;
  const version = dream.analysis.engineVersion ?? '';
  if (version && !/^local-oracle-1\.(?:0|1)(?:\.|$)/.test(version)) return dream;
  const analysis = analyseDream(dream, new Date(dream.createdAt));
  return { ...dream, analysis, clusterId: deriveClusterId({ analysis }) };
}
