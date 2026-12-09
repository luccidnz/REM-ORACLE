import { validateFragmentText } from './phaseTwo.js';

/** Text-only capture contract. No inferred title, analysis, audio or dream mutation. */
export interface DreamFragment {
  readonly id: string;
  readonly text: string;
  readonly capturedAt: string;
}
export const FRAGMENT_BACKUP_KIND = 'rem-oracle.fragments';
export const MAX_FRAGMENT_BACKUP_RECORDS = 10000;
export const MAX_FRAGMENT_BACKUP_CHARS = 16000000;
const ID = /^[A-Za-z0-9_-]{1,128}$/;
function validTimestamp(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString() === value;
}
export function parseFragment(value: unknown): DreamFragment {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid fragment record.');
  const record = value as Record<string, unknown>;
  if (typeof record.id !== 'string' || !ID.test(record.id)) throw new Error('Invalid fragment identifier.');
  const checked = validateFragmentText(record.text);
  if (!checked.ok || checked.text !== record.text) throw new Error('Invalid or non-canonical fragment text.');
  if (!validTimestamp(record.capturedAt)) throw new Error('Invalid fragment capture date.');
  return { id: record.id, text: checked.text, capturedAt: record.capturedAt };
}
export function createFragment(id: string, input: unknown, capturedAt: string): DreamFragment {
  const checked = validateFragmentText(input);
  if (!checked.ok) throw new Error('Cannot capture fragment: ' + checked.reason);
  return parseFragment({ id, text: checked.text, capturedAt });
}
export function sameFragment(a: DreamFragment, b: DreamFragment): boolean {
  return a.id === b.id && a.text === b.text && a.capturedAt === b.capturedAt;
}
function validateRecords(records: unknown): DreamFragment[] {
  if (!Array.isArray(records) || records.length > MAX_FRAGMENT_BACKUP_RECORDS) throw new Error('Invalid fragment backup record count.');
  const result = records.map(parseFragment);
  const seen = new Set<string>();
  for (const record of result) {
    if (seen.has(record.id)) throw new Error('Duplicate fragment ID in backup.');
    seen.add(record.id);
  }
  return result;
}
export function encodeFragmentBackup(records: readonly DreamFragment[]): string {
  const json = JSON.stringify({ kind: FRAGMENT_BACKUP_KIND, version: 1, fragments: validateRecords(records) });
  if (json.length > MAX_FRAGMENT_BACKUP_CHARS) throw new Error('Fragment backup exceeds supported size.');
  return json;
}
export function decodeFragmentBackup(json: string): DreamFragment[] {
  if (typeof json !== 'string' || json.length > MAX_FRAGMENT_BACKUP_CHARS) throw new Error('Fragment backup exceeds supported size.');
  const payload: unknown = JSON.parse(json);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('Invalid fragment backup.');
  const value = payload as Record<string, unknown>;
  if (value.kind !== FRAGMENT_BACKUP_KIND || value.version !== 1) throw new Error('Unsupported fragment backup format.');
  return validateRecords(value.fragments);
}
export function planFragmentMerge(existing: readonly DreamFragment[], incoming: readonly DreamFragment[]) {
  const existingById = new Map(validateRecords(existing).map(record => [record.id, record]));
  const insert: DreamFragment[] = [];
  let unchanged = 0;
  for (const record of validateRecords(incoming)) {
    const current = existingById.get(record.id);
    if (!current) insert.push(record);
    else if (sameFragment(current, record)) unchanged++;
    else throw new Error('Fragment ID conflict; no records restored.');
  }
  return { insert, unchanged };
}
