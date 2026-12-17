import {otherSpeechRanges} from './quotationRanges.js';
import { recurringWording } from './contextualCues.js';
// Read-only narrative cues. This is a conservative text parser, not a
// reconstruction of events or an inference about the dreamer's history.
export type NarrativeBeat={kind:'opening'|'turning-point'|'ending';excerpt:string};
export type FeelingCue={feeling:string;phase:'waking'|'dream'|'unspecified';index:number};
const feelings='calm|peaceful|afraid|scared|terrified|anxious|worried|sad|grief|relieved|relief|happy|joyful|angry|confused|curious|wonder|awe|lonely|safe|hopeful|stressed|uneasy|overwhelmed|numb|homesick|heartbroken|frustrated|excited|love|loving|embarrassed|fear|joy|sadness|anger|confusion';
const clip=(s:string)=>s.length<=220?s:s.slice(0,217).trimEnd()+'…';
const tail=(s:string)=>s.length<=220?s:'…'+s.slice(-217).trimStart();
export function narrativeBeats(content:string):NarrativeBeat[]{
 const sentences=content.trim().match(/[^.!?\n]+(?:[.!?]+|(?=\n|$))/g)?.map(s=>s.trim()).filter(s=>/[\p{L}\p{N}]/u.test(s))??[];
 if(!sentences.length)return [];
 const result:NarrativeBeat[]=[{kind:'opening',excerpt:clip(sentences[0]!)}];
 const pivot=sentences.findIndex((s,i)=>i>0&&/\b(?:suddenly|unexpectedly|at that moment|everything changed|turned into|transformed into|but then)\b/i.test(s)&&!/\b(?:not|never)\s+(?:suddenly|unexpectedly|turned into|transformed into)\b/i.test(s));
 const ending=sentences.length-1;
 if(pivot>0)result.push({kind:'turning-point',excerpt:clip(sentences[pivot]!)});
 // If the final sentence is also a turning point, label its ending rather
 // than omitting it. Preserve the actual final words of a long sentence.
 if(ending>0){if(ending===pivot)result.pop();result.push({kind:'ending',excerpt:tail(sentences[ending]!)});}
 return result;
}
export function explicitFeelingCues(content:string):FeelingCue[]{
 const text=content.replace(/’/g,"'");
 const re=new RegExp("\\b(i woke feeling|i woke up feeling|i woke with|i awoke feeling|i awoke and felt|i woke up and felt|i woke and felt|i felt|i was feeling|i became|i was)\\s+(?:(?:very|quite|really|so|extremely)\\s+)?("+feelings+")\\b","gi");
 const cues:FeelingCue[]=[];
 const quoted=otherSpeechRanges(content);let quoteIndex=0;
 for(const m of text.matchAll(re)){
  const index=m.index??0;
  while(quoteIndex<quoted.length&&quoted[quoteIndex]![1]<=index)quoteIndex++;
  if(quoteIndex<quoted.length&&quoted[quoteIndex]![0]<index+m[0].length)continue;
  const preceding=(text.slice(Math.max(0,index-64),index).split(/[.!?;\n]/).pop()??'').toLowerCase();
  const phase:FeelingCue['phase']=/^i (?:woke|awoke)/i.test(m[1]!)||/\b(?:on waking|after waking|when i woke)\s*,?\s*$/.test(preceding)?'waking':/\b(?:in (?:my|the) dream|while dreaming)\s*,?\s*$/.test(preceding)?'dream':'unspecified';
  if(/\b(?:if|whether|wish(?:ed)?|imagined|pretended|as though|as if)\s+$/.test(preceding))continue;
  // Explicitly reported speech by another person is not the dreamer's feeling.
  if(/\b(?:he|she|they|someone|my (?:friend|partner|mother|father|mum|dad|brother|sister))\s+(?:said|told me|whispered|shouted)\s*(?:that\s+|[:,"“]\s*)?$/i.test(preceding))continue;
  if(/^\s+(?:for|about)\b/i.test(text.slice(index+m[0].length))&&m[2]!.toLowerCase()==='safe')continue;
  cues.push({feeling:m[2]!.toLowerCase(),phase,index});
  let offset=index+m[0].length,rest=text.slice(offset);
  for(let n=0;n<4;n++){
   const next=new RegExp("^(?:,\\s*(?:and\\s+)?|\\s+and\\s+|\\s+but\\s+)(?:(?:very|quite|really|so)\\s+)?("+feelings+")\\b","i").exec(rest);
   if(!next)break;
   const nextIndex=offset+next[0].length-next[1]!.length;
   if(quoteIndex<quoted.length&&quoted[quoteIndex]![0]<offset+next[0].length)break;
   cues.push({feeling:next[1]!.toLowerCase(),phase,index:nextIndex});offset+=next[0].length;rest=rest.slice(next[0].length);
  }
 }
 return cues.slice(0,16);
}
export function dreamNarrative(content:string){
 const beats=narrativeBeats(content);
 const cues=explicitFeelingCues(content);
 const distinct=[...new Set(cues.map(c=>c.feeling))];
 const waking=[...new Set(cues.filter(c=>c.phase==='waking').map(c=>c.feeling))];
 const inDream=[...new Set(cues.filter(c=>c.phase==='dream').map(c=>c.feeling))];
 const separate=cues.filter(c=>c.phase!=='waking');
 const recurring=Boolean(recurringWording(content));
 const questions:string[]=[];
 if(beats.some(b=>b.kind==='turning-point'))questions.push('What changed at the marked turning point, and how did you respond?');
 if(waking.length&&separate.length)questions.push('How did the feelings you described on waking compare with the feelings elsewhere in the account?');
 else if(distinct.length>1)questions.push('Did these different feelings occur together, or did one give way to another?');
 if(recurring)questions.push('Across repetitions, which events, choices or feelings stay the same, and which change?');
 return {beats,cues,distinct,waking,inDream,recurring,questions};
}
