export type AtlasLens = 'all' | 'kept' | 'lucid' | 'linked';

type AtlasDream = {
  id: string; title: string; content: string; dreamDate: string;
  isPinned: boolean; isFavourite: boolean; isLucid: boolean;
  analysis: { summary: string; symbols: readonly {label: string}[]; themes: readonly {label: string}[] };
};
type AtlasEdge = { fromDreamId: string; toDreamId: string; score: number };

export function atlasLinkedScores(connections: readonly AtlasEdge[], selectedId: string | null) {
  const result = new Map<string, number>();
  if (!selectedId) return result;
  for (const edge of connections) {
    const other: string | null = edge.fromDreamId === selectedId ? edge.toDreamId : edge.toDreamId === selectedId ? edge.fromDreamId : null;
    if (other && other !== selectedId) result.set(other, Math.max(result.get(other) ?? 0, edge.score));
  }
  return result;
}

export function filterAtlasDreams<T extends AtlasDream>(dreams: readonly T[], query: string, lens: AtlasLens, linked: ReadonlyMap<string, number>): T[] {
  const needle = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return dreams.filter(d => {
    if (lens === 'kept' && !d.isPinned && !d.isFavourite) return false;
    if (lens === 'lucid' && !d.isLucid) return false;
    if (lens === 'linked' && !linked.has(d.id)) return false;
    const searchable=[d.title,d.content,d.dreamDate,d.analysis.summary,...d.analysis.symbols.map(s=>s.label),...d.analysis.themes.map(t=>t.label)].join(' ').toLowerCase();
    return needle.every(word=>searchable.includes(word));
  }).sort((a,b) => (lens === 'linked' ? (linked.get(b.id) ?? 0)-(linked.get(a.id) ?? 0) : 0)
    || Number(b.isPinned)-Number(a.isPinned) || Number(b.isFavourite)-Number(a.isFavourite)
    || b.dreamDate.localeCompare(a.dreamDate) || a.id.localeCompare(b.id));
}

export function rediscoverDream<T extends {id: string}>(dreams: readonly T[], selectedId: string | null, random = Math.random): T | undefined {
  if (!dreams.length) return undefined;
  const alternatives = dreams.filter(d => d.id !== selectedId);
  const pool = alternatives.length ? alternatives : dreams;
  const value = random();
  const index = Number.isFinite(value) ? Math.min(pool.length-1,Math.max(0,Math.floor(value*pool.length))) : 0;
  return pool[index];
}
