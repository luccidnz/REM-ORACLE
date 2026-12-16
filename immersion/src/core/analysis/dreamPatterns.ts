import {matchDreamMeanings,type MatchedMeaning} from './dreamMeanings.js';
import {dreamNarrative} from './dreamNarrative.js';

// Original archetypal metaphors, not assessments of personality, external beings,
// universal religious teachings or evidence of events outside the dream.
type RoleRule={id:string;title:string;requires:readonly (readonly string[])[];symbolic:string;spiritual:string;question:string};
const RULES:readonly RoleRule[]=[
 {id:'guide',title:'The Guide',requires:[['guide'],['forest','road','journey','bridge','door','cliff','mountain','maze']],symbolic:'A guiding figure alongside a journey or threshold may invite reflection on trust, advice and the direction you choose. Notice whether the guidance was welcome or unwanted.',spiritual:'The Guide may be contemplated as an archetype of discernment and learning, without assuming that the figure came from outside your own experience.',question:'When did you follow, question or choose your own direction?'},
 {id:'threshold',title:'The Threshold',requires:[['door','locked-door','open-door','bridge','cliff','ocean-crossing'],['key','guide','searching','jumping','falling','journey','coercion','return','crossing']],symbolic:'A boundary alongside an action can invite reflection on what changes between one situation and another. The ability to choose that movement matters.',spiritual:'A threshold can serve as a metaphor for transition, readiness or the meeting of familiar and unfamiliar experience.',question:'What did crossing, stopping or remaining at the threshold mean to you?'},
 {id:'witness',title:'The Witness',requires:[['lucidity'],['mirror','double','transformation','flight','space']],symbolic:'Awareness of dreaming alongside an unusual image may invite reflection on the difference between observing an experience and directing it.',spiritual:'The Witness can be contemplated as a metaphor for awareness of experience, without asserting a separate consciousness or supernatural ability.',question:'What changed when you noticed you were dreaming?'},
 {id:'shadow',title:'The Unfamiliar',requires:[['shadow','mask','double','stranger'],['mirror','pursuit','transformation','searching']],symbolic:'An unfamiliar image alongside recognition, pursuit or change may invite reflection on qualities you find difficult to place. It need not represent a hidden part of your personality.',spiritual:'The unfamiliar may be approached as an archetypal image of uncertainty or self-inquiry, not as evidence of an attached entity or a hidden truth.',question:'Which qualities of the figure or image felt familiar, unfamiliar or contradictory?'},
 {id:'lineage',title:'The Keeper of Memory',requires:[['ancestor','family'],['gift','childhood','return','house']],symbolic:'A family or ancestral figure alongside memory, home or receiving something may invite reflection on belonging, continuity and inherited associations.',spiritual:'Lineage can be contemplated through your own cultural and spiritual framework. These motifs do not establish that an ancestor communicated with you.',question:'What personal memories or associations make this figure meaningful to you?'},
 {id:'renewal',title:'The Changing Form',requires:[['transformation','butterfly','pregnancy'],['garden','tree','flowers','water','fire','mirror','return','door']],symbolic:'Imagery of changing form alongside growth, change or a boundary may invite reflection on what remains familiar and what is becoming different.',spiritual:'Changing form can be explored as a metaphor for impermanence and renewal, not a requirement to undergo a particular spiritual experience.',question:'What was changing, and what remained the same?'},
 {id:'guardian',title:'The Protector',requires:[['dog','dragon','wolf','family','friend','stranger'],['rescue']],symbolic:'A figure alongside helping or rescue may invite reflection on support, care and vulnerability. The actual roles in the scene matter more than the figure alone.',spiritual:'Protection may be contemplated as an archetypal image of care and connection, rather than proof of an external guardian.',question:'Who helped whom, and how did that change the experience?'},
 {id:'seeker',title:'The Seeker',requires:[['searching','lost'],['maze','key','road','forest','mountain','door','book','oasis']],symbolic:'Searching alongside an image of direction or access may invite reflection on a question, task or destination that matters to you.',spiritual:'The Seeker can be read as a metaphor for inquiry and exploration without assuming there is a single hidden answer.',question:'Were you searching for a destination, an answer, a person or something else?'},
];
export function archetypalReadings(matches:readonly MatchedMeaning[]){
 const byId=new Map(matches.map(m=>[m.entry.id,m]));
 return RULES.flatMap(rule=>{
  const groups=rule.requires.map(group=>group.flatMap(id=>{const found=byId.get(id);return found?[found]:[];}));
  if(groups.some(g=>!g.length))return [];
  const evidence=[...new Map(groups.flat().map(m=>[m.entry.id,m])).values()].sort((a,b)=>a.index-b.index).map(m=>({title:m.entry.title,wording:m.evidence[0]??m.entry.title}));
  return [{id:rule.id,title:rule.title,symbolic:rule.symbolic,spiritual:rule.spiritual,question:rule.question,evidence}];
 });
}

export type MotifRecord={id:string;title:string;content:string;createdAt:string;dreamDate:string};
const excluded=new Set(['recurrence','lucidity','false-awakening','journey','transformation','crossing']);
// A repeated motif is a textual overlap, not evidence that two dreams have the
// same meaning. Count distinct saved records, never repeated words in one record.
export const ECHO_PAGE_SIZE=60;
export function recordedMotifEchoes(current:MotifRecord,records:readonly MotifRecord[],page=0){
 const seen=new Set([current.id]);
 const unique=records.slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt)||a.id.localeCompare(b.id)).filter(r=>{if(seen.has(r.id))return false;seen.add(r.id);return true;});
 const lastPage=Math.max(0,Math.ceil(unique.length/ECHO_PAGE_SIZE)-1);
 const pageIndex=Number.isFinite(page)?Math.max(0,Math.min(lastPage,Math.floor(page))):0;
 const offset=pageIndex*ECHO_PAGE_SIZE;
 const candidates=unique.slice(offset,offset+ECHO_PAGE_SIZE);
 const own=matchDreamMeanings(current.content).filter(m=>!excluded.has(m.entry.id));
 const ownIds=new Set(own.map(m=>m.entry.id));
 const indexed=candidates.flatMap(r=>{const matches=matchDreamMeanings(r.content,ownIds);const ids=new Set(matches.map(m=>m.entry.id));if(!ids.size)return [];const narrative=dreamNarrative(r.content);return [{record:r,ids,matches,feelings:narrative.distinct.slice(0,8),waking:narrative.waking.slice(0,8),inDream:narrative.inDream.slice(0,8),unspecified:[...new Set(narrative.cues.filter(c=>c.phase==='unspecified').map(c=>c.feeling))].slice(0,8)}];});
 const motifs=own.map(m=>({id:m.entry.id,title:m.entry.title,records:indexed.filter(r=>r.ids.has(m.entry.id)).map(r=>({id:r.record.id,title:r.record.title,dreamDate:r.record.dreamDate,feelings:r.feelings,waking:r.waking}))})).filter(m=>m.records.length>0).sort((a,b)=>b.records.length-a.records.length||a.title.localeCompare(b.title));
 const narrative=dreamNarrative(current.content);
 const currentUnspecified=[...new Set(narrative.cues.filter(c=>c.phase==='unspecified').map(c=>c.feeling))].slice(0,8);
 // Compare multi-motif overlaps separately from single common dictionary words.
 const combinations=indexed.map(row=>{
  const shared=own.filter(m=>row.ids.has(m.entry.id)).map(m=>({id:m.entry.id,title:m.entry.title}));
  const firstOrder=own.filter(m=>row.ids.has(m.entry.id)).slice().sort((a,b)=>a.index-b.index||a.entry.id.localeCompare(b.entry.id));
  const otherOrder=row.matches.slice().sort((a,b)=>a.index-b.index||a.entry.id.localeCompare(b.entry.id));
  // Overlapping aliases can occur at the same index. Do not infer an order for ties.
  const comparable=shared.length>=2&&new Set(firstOrder.map(m=>m.index)).size===shared.length&&new Set(otherOrder.map(m=>m.index)).size===shared.length;
  const order=comparable?(firstOrder.every((m,i)=>m.entry.id===otherOrder[i]?.entry.id)?'same' as const:'different' as const):'unclear' as const;
  const comparison=(a:readonly string[],b:readonly string[])=>({shared:a.filter(f=>b.includes(f)),onlyCurrent:a.filter(f=>!b.includes(f)),onlyOther:b.filter(f=>!a.includes(f)),comparable:Boolean(a.length&&b.length)});
  const feelingComparison=comparison(narrative.distinct.slice(0,8),row.feelings);
  const wakingComparison=comparison(narrative.waking.slice(0,8),row.waking);
  const dreamComparison=comparison(narrative.inDream.slice(0,8),row.inDream);
  const unspecifiedComparison=comparison(currentUnspecified,row.unspecified);
  return {id:row.record.id,title:row.record.title,dreamDate:row.record.dreamDate,shared,order,feelings:row.feelings,waking:row.waking,feelingComparison,wakingComparison,dreamComparison,unspecifiedComparison};
 }).filter(row=>row.shared.length>=2).sort((a,b)=>b.shared.length-a.shared.length||b.dreamDate.localeCompare(a.dreamDate)||a.id.localeCompare(b.id)).slice(0,6);
 return {combinations,checked:candidates.length,available:unique.length,pageIndex,lastPage,first: candidates.length?offset+1:0,last:offset+candidates.length,motifs,currentFeelings:narrative.distinct.slice(0,8),currentWaking:narrative.waking.slice(0,8),currentInDream:narrative.inDream.slice(0,8),currentUnspecified};
}
