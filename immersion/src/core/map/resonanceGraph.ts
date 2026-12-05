export type GraphMotif={key:string;label:string;kind:'symbol'|'theme';ids:ReadonlySet<string>};
export type GraphRelation={key:string;a:GraphMotif;b:GraphMotif;count:number;ruleLinked:boolean};
export function resonanceNeighbourhood<T extends GraphRelation>(relationships:readonly T[],focus:string|null,includeRules:boolean,limit=6){
 const eligible=relationships.filter(r=>includeRules||!r.ruleLinked);
 const rank=(a:T,b:T)=>b.count-a.count||Number(a.ruleLinked)-Number(b.ruleLinked)||a.key.localeCompare(b.key);
 const strongest=eligible.slice().sort(rank);
 const centre=focus&&strongest.some(r=>r.a.key===focus||r.b.key===focus)?focus:strongest[0]?.a.key??null;
 const edges=strongest.filter(r=>r.a.key===centre||r.b.key===centre).slice(0,Math.max(0,Math.min(6,Math.floor(limit))));
 const nodes=edges.map((edge,i)=>({motif:edge.a.key===centre?edge.b:edge.a,edge,angle:-Math.PI/2+i*2*Math.PI/Math.max(1,edges.length)}));
 return {centre,nodes,edges,eligibleCount:eligible.length};
}
