import { z } from 'zod';
import { EMOTION_KEYS, type DreamRecord } from '@/core/models';
import { DreamRepository } from '@/db/repositories/DreamRepository';

const finite = z.number().finite();
const EmotionSchema = z.object({ key: z.enum(EMOTION_KEYS), score: finite.min(0).max(1) });
const SymbolSchema = z.object({
  canonical: z.string().min(1).max(120),
  label: z.string().min(1).max(160),
  occurrences: z.number().int().min(1).max(10_000),
  confidence: finite.min(0).max(1),
  evidence: z.array(z.string().max(160)).max(20),
});
const ThemeSchema = z.object({ key: z.string().min(1).max(120), label: z.string().min(1).max(160), score: finite.min(0).max(1) });
const AnalysisSchema = z.object({
  summary: z.string().max(5_000),
  interpretation: z.string().max(20_000),
  reflectionPrompts: z.array(z.string().max(2_000)).max(20),
  emotions: z.array(EmotionSchema).max(20),
  symbols: z.array(SymbolSchema).max(100),
  themes: z.array(ThemeSchema).max(100),
  dominantMood: z.enum(['calm', 'luminous', 'mystery', 'shadow', 'chaos', 'grief', 'power']),
  emotionalIntensity: finite.min(0).max(1),
  valence: finite.min(-1).max(1),
  arousal: finite.min(0).max(1),
  featureVector: z.object({
    values: z.array(finite.min(-1).max(1)).length(128),
    dimensions: z.literal(128),
    version: z.literal('hashed-text-128-v1'),
  }).refine((value) => value.values.length === value.dimensions, 'Feature vector length does not match its dimensions.'),
  source: z.literal('local-oracle-v1'),
  engineVersion: z.string().min(1).max(120),
  generatedAt: z.string().datetime(),
  disclaimer: z.string().max(2_000),
});
const DreamSchema = z.object({
  id: z.string().min(1).max(160),
  title: z.string().min(1).max(120),
  content: z.string().min(1).max(20_000),
  dreamDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  isLucid: z.boolean(),
  audioUri: z.string().nullable().optional(),
  analysis: AnalysisSchema,
  position: z.object({ x: finite.min(-100).max(100), y: finite.min(-100).max(100), z: finite.min(-100).max(100) }),
  clusterId: z.string().min(1).max(160),
  isPinned: z.boolean(),
  isFavourite: z.boolean(),
});
const BackupSchema = z.object({
  format: z.literal('rem-oracle-backup'),
  version: z.literal(1),
  exportedAt: z.string().datetime(),
  audioIncluded: z.literal(false).optional(),
  dreams: z.array(DreamSchema).max(2_000),
}).superRefine((value, context) => {
  const ids = new Set<string>();
  value.dreams.forEach((dream, index) => {
    if (ids.has(dream.id)) context.addIssue({ code: 'custom', path: ['dreams', index, 'id'], message: 'Duplicate dream ID.' });
    ids.add(dream.id);
  });
});

export function createBackupJson(dreams: DreamRecord[]): string {
  const portableDreams = dreams.map((dream) => ({ ...dream, audioUri: null }));
  const payload=JSON.stringify(
    { format: 'rem-oracle-backup', version: 1, exportedAt: new Date().toISOString(), audioIncluded: false, dreams: portableDreams },
    null,
    2,
  );
  // Refuse to produce a portable backup the existing decoder cannot restore.
  decodeBackupJson(payload);
  return payload;
}

export function decodeBackupJson(json: string): DreamRecord[] {
  if (json.length > 80_000_000) throw new Error('This backup is too large to import safely.');
  const parsed = BackupSchema.parse(JSON.parse(json));
  const dreams = parsed.dreams.map((dream) => ({ ...dream, audioUri: null })) as DreamRecord[];
  return dreams;
}

export async function importBackupJson(json: string,mayMutate:()=>boolean=()=>true): Promise<number> {
  const dreams=decodeBackupJson(json);
  if(!mayMutate())throw new Error('Vault busy or unavailable; no replacement was started.');
  await DreamRepository.replaceAll(dreams);
  return dreams.length;
}

export async function mergeBackupJson(json:string,mayMutate:()=>boolean=()=>true){
  const dreams=decodeBackupJson(json);
  if(!mayMutate())throw new Error('Vault busy or unavailable; no recovery was started.');
  return DreamRepository.mergeMissing(dreams);
}
