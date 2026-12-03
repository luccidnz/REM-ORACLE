import type {
  DreamAnalysis,
  DreamDraft,
  DreamMood,
  DreamSymbol,
  DreamTheme,
  EmotionKey,
  EmotionScore,
  FeatureVector,
} from '../models.js';
import { hashString } from '../../utils/hash.js';
import { EMOTION_LEXICON, SYMBOL_RULES, THEME_LABELS } from './lexicons.js';

import { readNarrative } from './reading.js';

export const ENGINE_VERSION = 'local-oracle-1.2.0';

const STOP_WORDS = new Set([
  'the', 'and', 'that', 'with', 'from', 'this', 'then', 'was', 'were', 'have', 'had', 'into', 'like', 'just',
  'about', 'there', 'their', 'they', 'them', 'when', 'where', 'what', 'which', 'while', 'could', 'would', 'should',
  'dream', 'dreaming', 'my', 'me', 'i', 'we', 'our', 'you', 'your', 'it', 'its', 'of', 'to', 'in', 'on', 'at', 'for',
  'a', 'an', 'is', 'are', 'be', 'been', 'as', 'but', 'or', 'not', 'so', 'very', 'really', 'some', 'all', 'out', 'up',
]);

const DISCLAIMER =
  'REM ORACLE offers symbolic reflection, not diagnosis, prediction, or objective truth. Keep what resonates and leave what does not.';

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1);
}

function countOccurrences(haystack: string, term: string): number {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matches = haystack.match(new RegExp(`\\b${escaped}\\b`, 'gi'));
  return matches?.length ?? 0;
}

function scoreEmotions(text: string): EmotionScore[] {
  const normalised = text.toLowerCase();
  const scores = Object.entries(EMOTION_LEXICON).map(([key, terms]) => {
    let raw = 0;
    for (const term of terms) {
      const count = countOccurrences(normalised, term);
      raw += count * (term.includes(' ') ? 1.4 : 1);
    }
    return { key: key as EmotionKey, raw };
  });

  const nonZero = scores.filter(({ raw }) => raw > 0)
    .map(({ key, raw }) => ({ key, score: raw / (raw + 1.5) }))
    .sort((a, b) => b.score - a.score);
  return nonZero.slice(0, 5);
}

function extractSymbols(text: string): DreamSymbol[] {
  const normalised = text.toLowerCase();
  const symbols: DreamSymbol[] = [];

  for (const rule of SYMBOL_RULES) {
    const evidence: string[] = [];
    let occurrences = 0;
    for (const term of rule.terms) {
      const count = countOccurrences(normalised, term);
      if (count > 0) {
        occurrences += count;
        evidence.push(term);
      }
    }
    if (occurrences > 0) {
      symbols.push({
        canonical: rule.canonical,
        label: rule.label,
        occurrences,
        confidence: Math.min(0.98, 0.52 + occurrences * 0.12 + evidence.length * 0.04),
        evidence: evidence.slice(0, 5),
      });
    }
  }
  const salience = (s: DreamSymbol) => Math.min(4, s.occurrences) + (s.canonical === 'confrontation' || s.canonical === 'possession' ? 2 : s.canonical === 'bed' ? -0.5 : 0);
  return symbols.sort((a, b) => salience(b) - salience(a) || b.confidence - a.confidence).slice(0, 20);
}

function deriveThemes(symbols: DreamSymbol[], emotions: EmotionScore[], isLucid: boolean): DreamTheme[] {
  const scores = new Map<string, number>();
  for (const symbol of symbols) {
    const rule = SYMBOL_RULES.find((candidate) => candidate.canonical === symbol.canonical);
    for (const theme of rule?.themes ?? []) {
      scores.set(theme, (scores.get(theme) ?? 0) + symbol.confidence * (1 + Math.min(2, symbol.occurrences - 1) * 0.15));
    }
  }

  for (const emotion of emotions) {
    if (emotion.key === 'fear') scores.set('fear', (scores.get('fear') ?? 0) + emotion.score);
    if (emotion.key === 'love') scores.set('connection', (scores.get('connection') ?? 0) + emotion.score);
    if (emotion.key === 'power') scores.set('agency', (scores.get('agency') ?? 0) + emotion.score);
    if (emotion.key === 'longing') scores.set('calling', (scores.get('calling') ?? 0) + emotion.score * 0.8);
    if (emotion.key === 'awe' || emotion.key === 'wonder') scores.set('revelation', (scores.get('revelation') ?? 0) + emotion.score * 0.7);
  }
  if (isLucid) scores.set('awareness', (scores.get('awareness') ?? 0) + 1.2);

  const max = Math.max(1, ...scores.values());
  return [...scores.entries()]
    .map(([key, raw]) => ({ key, label: THEME_LABELS[key] ?? key, score: Math.min(1, raw / max) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
}

function computeFeatureVector(text: string): FeatureVector {
  const dimensions = 128;
  const values = new Array<number>(dimensions).fill(0);
  for (const token of tokenize(text)) {
    if (STOP_WORDS.has(token)) continue;
    const hash = hashString(token);
    const index = hash % dimensions;
    const sign = ((hash >>> 8) & 1) === 0 ? 1 : -1;
    values[index] = (values[index] ?? 0) + sign * (1 + Math.min(2, token.length / 8));
  }
  const norm = Math.sqrt(values.reduce((sum, value) => sum + value * value, 0)) || 1;
  return {
    dimensions,
    values: values.map((value) => Number((value / norm).toFixed(6))),
    version: 'hashed-text-128-v1',
  };
}

function dominantMood(emotions: EmotionScore[], themes: DreamTheme[]): DreamMood {
  const score = (key: EmotionKey) => emotions.find((entry) => entry.key === key)?.score ?? 0;
  const theme = (key: string) => themes.find((entry) => entry.key === key)?.score ?? 0;
  if (score('fear') + score('anger') > 1.15) return 'chaos';
  if (score('grief') > 0.55) return 'grief';
  if (score('power') > 0.62 || theme('agency') > 0.72) return 'power';
  if (score('calm') + score('love') > 1.0) return 'calm';
  if (score('awe') + score('joy') > 1.0) return 'luminous';
  if (theme('shadow') > 0.5 || score('fear') > 0.48) return 'shadow';
  return 'mystery';
}

function emotionalMetrics(emotions: EmotionScore[]): { intensity: number; valence: number; arousal: number } {
  const byKey = new Map(emotions.map((entry) => [entry.key, entry.score]));
  const get = (key: EmotionKey) => byKey.get(key) ?? 0;
  const positive = get('joy') + get('love') + get('calm') + get('awe') * 0.5 + get('power') * 0.35;
  const negative = get('fear') + get('grief') + get('anger') + get('shame') + get('confusion') * 0.35;
  const valence = Math.max(-1, Math.min(1, (positive - negative) / Math.max(1, positive + negative)));
  const arousalEvidence = get('fear') * 0.8 + get('anger') * 0.9 + get('awe') * 0.55 + get('power') * 0.7 + get('joy') * 0.5;
  const arousal = emotions.length === 0 ? 0 : Math.min(1, arousalEvidence + 0.12);
  const intensity = Math.min(1, emotions.reduce((sum, entry) => sum + entry.score, 0) / Math.max(1.5, emotions.length * 0.62));
  return { intensity, valence, arousal };
}

export function analyseDream(draft: DreamDraft, now = new Date()): DreamAnalysis {
  const text = `${draft.title}. ${draft.content}`.trim();
  const emotions = scoreEmotions(draft.content);
  const symbols = extractSymbols(draft.content);
  const themes = deriveThemes(symbols, emotions, draft.isLucid);
  const metrics = emotionalMetrics(emotions);
  return {
    ...readNarrative(draft, symbols, emotions),
    emotions,
    symbols,
    themes,
    dominantMood: dominantMood(emotions, themes),
    emotionalIntensity: Number(metrics.intensity.toFixed(4)),
    valence: Number(metrics.valence.toFixed(4)),
    arousal: Number(metrics.arousal.toFixed(4)),
    featureVector: computeFeatureVector(text),
    source: 'local-oracle-v1',
    engineVersion: ENGINE_VERSION,
    generatedAt: now.toISOString(),
    disclaimer: DISCLAIMER,
  };
}
