/**
 * Phase II capability gates. Pure, offline, default-off. A capability becomes
 * visible only after its dependencies and its own acceptance gate are enabled.
 * QA may supply explicit overrides; no remote flags or user data are involved.
 */
export const PHASE_TWO_DEFAULTS = Object.freeze({
  fragments: false,
  morningSanctuary: false,
  voiceCapture: false,
  morningEchoRouting: false,
  personalLexicon: false,
  fingerprints: false,
  dreamEchoes: false,
} as const);

export type PhaseTwoCapability = keyof typeof PHASE_TWO_DEFAULTS;
export type PhaseTwoFlags = Readonly<Record<PhaseTwoCapability, boolean>>;

export function resolvePhaseTwoFlags(overrides: Partial<PhaseTwoFlags> = {}): PhaseTwoFlags {
  const enabled = (key: PhaseTwoCapability) => overrides[key] === true;
  const fragments = enabled('fragments');
  const morningSanctuary = fragments && enabled('morningSanctuary');
  const personalLexicon = enabled('personalLexicon');
  const fingerprints = personalLexicon && enabled('fingerprints');
  return Object.freeze({
    fragments,
    morningSanctuary,
    voiceCapture: morningSanctuary && enabled('voiceCapture'),
    morningEchoRouting: morningSanctuary && enabled('morningEchoRouting'),
    personalLexicon,
    fingerprints,
    dreamEchoes: fingerprints && enabled('dreamEchoes'),
  });
}

/** Separate from full-dream validation: do not pad, title or interpret fragments. */
export const MAX_FRAGMENT_LENGTH = 20000;
export type FragmentTextResult =
  | { ok: true; text: string }
  | { ok: false; reason: 'empty' | 'too-long' | 'invalid-type' };

export function validateFragmentText(input: unknown): FragmentTextResult {
  if (typeof input !== 'string') return { ok: false, reason: 'invalid-type' };
  const text = input.trim();
  if (!text) return { ok: false, reason: 'empty' };
  if (text.length > MAX_FRAGMENT_LENGTH) return { ok: false, reason: 'too-long' };
  return { ok: true, text };
}
