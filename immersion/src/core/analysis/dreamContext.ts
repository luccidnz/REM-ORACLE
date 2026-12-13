// Conservative, read-only context rules. These do not resolve arbitrary pronouns,
// infer real relationships, or reconstruct events that were not described.
const colourIds=new Set(['blue','red','green','white','black','purple','yellow','gold','orange','silver','pink','grey','brown']);
const animalIds=new Set(['dog','cat','bird','snake','horse','wolf','dragon','whale','butterfly','spider','insect','turtle','crow','bee','fish']);
export function contextualMotifUsage(id:string,term:string,text:string,index:number):'place-name'|'comparison'|null{
 if(!term)return null;
 const prefix=text.slice(Math.max(0,index-100),index);
 if(colourIds.has(id)&&/\b(?:place|home|house|building|shelter|centre|center|town|school|room)(?:\s+(?:that|which)\s+(?:is|was))?\s+(?:called|named)\s+(?:the\s+)?$/i.test(prefix))return 'place-name';
 if(animalIds.has(id)&&/\b(?:ran|running|walked|walking|moved|moving|crawled|crawling|swam|swimming|flew|flying|jumped|jumping|crept|creeping|behaved|acting)\b[^.!?\n]{0,38}\blike\s+(?:a|an)\s+(?:\w+\s+)?$/i.test(prefix))return 'comparison';
 return null;
}
type EventRule={id:string;pattern:RegExp;label:string;summary:string};
const rules:readonly EventRule[]=[
 {id:'departure',pattern:/\b(?:ran away from|run away from|left (?:a|the) (?:place|home|house)|left home)\b/i,label:'Leaving a place',summary:'leaving a place'},
 {id:'arrival',pattern:/\b(?:arrived at|ended up at|came to|returned to)\s+[^.!?\n]{0,55}\b(?:home|house)\b/i,label:'Arriving at a home',summary:'arrival at a home'},
 {id:'concealment',pattern:/\b(?:we|i|they)\s+(?:hid|concealed)\s+(?:them|her|him|the child|the boy|the girl)\b(?:\s+away)?/i,label:'Concealing someone',summary:'concealing someone'},
 {id:'search',pattern:/\b(?:others|(?:the\s+)?family|people|relatives)\b[^.!?\n]{0,55}\b(?:searched nearby|searched for (?:them|her|him|the child)|(?:were |was )?looking for (?:them|her|him|the child))\b/i,label:'Other people searching',summary:'others searching'},
 {id:'communication',pattern:/\b(?:i|we)\s+(?:remember\s+)?(?:tried|trying|attempted)\s+to\s+(?:tell|speak to|talk to|get|ask)\b/i,label:'Trying to communicate',summary:'an attempt to communicate'},
 {id:'unanswered',pattern:/\b(?:he|she|they|the person|another relative)\s+(?:ignored (?:me|us)|(?:didn't|did not|wouldn't|would not)\s+(?:acknowledge|answer|respond to)\s+(?:me|us))\b/i,label:'Communication not acknowledged',summary:'an unacknowledged interaction'},
 {id:'decision',pattern:/\b(?:i|we)\s+(?:considered saying|considered lying|thought about lying|thought about saying|(?:remember\s+)?feeling as if (?:i|we) should lie|felt as if (?:i|we) should lie)\b/i,label:'Considering what to say',summary:'considering what to say'},
 {id:'disclosure',pattern:/\b(?:we|i)\s+(?:told the truth|said yes (?:she|he|they) (?:was|were) there|admitted (?:she|he|they) (?:was|were) there)\b/i,label:'Disclosing what was known',summary:'a disclosure'},
 {id:'handover',pattern:/\b(?:(?:we|i)\s+handed\s+(?:her|him|them|the child)\s+back|(?:the child|the boy|the girl|she|he|they)\s+left with (?:the |a )?(?:visitor|relative|parent|mother|father))\b/i,label:'Handing someone back or leaving together',summary:'a handover or departure together'},
];
const otherEmotion=/\b(?:he|she|they|another relative|the child|the visitor|the parent|the stranger)\s+(?:(?:was|were)\s+\w+ing\s+and\s+)?(?:almost\s+)?(?:looked|appeared|seemed)\s+(?:very\s+|really\s+)?(worried|stressed|anxious|sad|angry|afraid|scared|calm|relieved|confused|happy|upset)\b/gi;
const hypothetical=/\b(?:if|wish(?:ed)?|wondered whether|imagined|pretended|considered (?:saying|whether)|thought about saying)\b/i;
export function relationalNarrative(content:string){
 const text=content.replace(/’/g,"'");
 const events=rules.flatMap(rule=>{
  const re=new RegExp(rule.pattern.source,'gi');
  for(const m of text.matchAll(re)){
   const index=m.index??0;
   const prior=text.slice(Math.max(0,index-100),index).split(/[.!?\n;]|\bbut\b/i).pop()??'';
   if(rule.id!=='decision'&&hypothetical.test(prior))continue;
   return [{id:rule.id,label:rule.label,summary:rule.summary,excerpt:content.slice(index,index+m[0].length),index}];
  }
  return [];
 }).sort((a,b)=>a.index-b.index);
 const apparentFeelings=[...text.matchAll(otherEmotion)].slice(0,6).map(m=>({feeling:m[1]!.toLowerCase(),excerpt:content.slice(m.index??0,(m.index??0)+m[0].length)}));
 const has=(id:string)=>events.some(e=>e.id===id);
 const family=/\b(?:child|children|daughter|son|niece|nephew|young relative|brother|sister|family|mother|father|mum|dad|parent|relative)\b/i.test(text);
 const readings:{id:string;symbolic:string;spiritual:string;question:string;evidence:string[]}[]=[];
 const add=(id:string,needed:string[],symbolic:string,spiritual:string,question:string)=>{if(needed.every(has))readings.push({id,symbolic,spiritual,question,evidence:events.filter(e=>needed.includes(e.id)).map(e=>e.excerpt)});};
 if(family)add('care',['concealment','search'],'The concealment and search place care, privacy and responsibility in tension. In a family setting, this may invite reflection on protecting someone while also considering the wishes and boundaries of others. The account does not establish why anyone acted as they did.','These actions may be contemplated as a tension between compassion, loyalty and respect for boundaries. Protection need not mean deciding for another person; consider the balance within your own values.','What did concealing the person mean to you in the dream, and how did you feel about the search?');
 add('communication',['communication','unanswered'],'Trying to communicate and not being acknowledged may bring attention to the wish to be heard or to have someone participate. Notice how the interaction felt to you, rather than assuming what the other figure intended.','The unacknowledged interaction can be contemplated as a metaphor for presence, listening and the limits of influencing another person.','What were you trying to communicate, and what did their response or lack of response mean to you?');
 add('integrity',['decision','disclosure'],'Considering what to say and then describing a disclosure introduces a possible conflict between loyalty, privacy and honesty. The decision itself may be more meaningful than the objects around it; it is not evidence of a real-life conflict.','The contemplated choice and disclosure may invite reflection on integrity alongside compassion, without prescribing what the dreamer should do in waking life.','What mattered to you when deciding what to say?');
 if(family)add('belonging',['departure','arrival'],'Leaving one place and arriving at a home in an account involving family may invite reflection on belonging, familiarity and where people turn. Whether the arrival felt safe, welcome or complicated is a question for the dreamer.','Movement between places may symbolise belonging and changing boundaries. Consider the meaning of home in your own experience rather than treating this movement as a message about the people involved.','What did the home represent to you, and how did the arrival change the scene?');
 add('resolution',['disclosure','handover'],'The disclosure and handover or departure introduce an outward change in the situation. Consider whether the resolution felt complete, conflicted or left something unsaid.','The closing actions may be contemplated as a metaphor for releasing responsibility or recognising its limits, rather than an instruction to let go of a particular person.','Did the ending feel resolved, or did something remain unsaid?');
 const summary=events.length>=3&&readings.length?'The account describes '+events.map(e=>e.summary).join('; ')+'.':null;
 return {events,apparentFeelings,readings:readings.slice(0,5),summary};
}
