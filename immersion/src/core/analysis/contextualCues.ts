import {otherSpeechRanges} from './quotationRanges.js';
// Conservative wording-level context. No external model, history lookup or storage writes.
const normalize=(s:string)=>s.toLowerCase().replace(/[’]/g,"'").replace(/\s+/g,' ');
export function recurringWording(content:string):string|null{
 const text=normalize(content);
 const pattern=/\b(?:recurring dream|repeated dream|dream(?:t|ed) (?:this|that|it) over and over|kept dreaming|same dream|dream repeated|(?:second|third|fourth|[2-9](?:nd|rd|th)) time (?:that )?(?:i(?:'ve| have| had)?|i'd) (?:dreamt|dreamed|dreaming)|dream(?:t|ed) (?:this|that|it) again)\b/g;
 for(const m of text.matchAll(pattern)){
  const before=text.slice(Math.max(0,(m.index??0)-45),m.index);
  if(!/\b(?:not|never|wasn't|was not)\s+(?:a |the )?$/.test(before))return m[0];
 }
 return null;
}
const colour=new Set(['blue','gold','red','green','white','black','purple','yellow','silver']);
const animals=new Set(['dog','dogs','puppy','cat','cats','kitten','bird','birds','eagle','owl','wolf','snake','horse','spider','whale','fish','butterfly','dragon','crow','bee','turtle','animal','animals','insect','insects']);
export function contextualOccurrence(text:string,term:string,index:number):boolean{
 const before=text.slice(Math.max(0,index-100),index);
 // A named place is not evidence that someone was cut off or alone.
 if(term==='golden'&&/^\s+eagles?\b/i.test(text.slice(index+6,index+25)))return false;
 if(term==='island'&&/\b(?:north|south|stewart|great barrier|waiheke)\s+$/i.test(before))return false;
 if(/^(?:flew|soared|eagle|eagles|owl|owls|birds)$/.test(term)&&/\b(?:not|never|no|without|didn't|wasn't)\s+(?:(?:a|an|the|any|haast)\s+){0,2}$/i.test(before))return false;
 if(term==='soared'&&/\b(?:prices?|costs?|profits?|sales|spirits?)\s+$/i.test(before))return false;
 if(term==='flew'&&(/\b(?:time|hours|days|weeks|years)\s+$/i.test(before)||/^\s+(?:off the handle|into a rage)\b/i.test(text.slice(index+3,index+30))))return false;
 const after=text.slice(index+term.length,index+term.length+65);
 if(colour.has(term)){
  if(term==='blue'&&/\bout of the\s+$/.test(before))return false;
  if(term==='red'&&/^\s+(?:tape|herring)\b/.test(after))return false;
  if(term==='green'&&/^\s+with envy\b/.test(after))return false;
  if(term==='white'&&/^\s+lie\b/.test(after))return false;
  // Only suppress a place name when explicitly described as a name/nickname.
  const name=new RegExp("\\b(?:nicknamed|named|called|known as)\\s+(?:the\\s+)?['\"]?"+term+"\\s+(?:house|home|place|building)\\b");
  if(name.test(text)&&/^\s+(?:house|home|place|building)\b/.test(after)&&(/\b(?:nicknamed|named|called|known as)\s+(?:the\s+)?['"]?$/.test(before)||/\b(?:the|from|at|to|of)\s+$/.test(before)))return false;
  if(name.test(text)&&/\b(?:from|at|to|of) the\s+$/.test(before)&&/^\s*(?:[,.!?;)]|and\b|$)/.test(after))return false;
 }
 if(animals.has(term)&&/\b(?:like|as if (?:i|he|she|they|we|it) (?:was|were))\s+(?:a |an |the )?$/.test(before)&&!/\b(?:i|we|they|he|she)\s+(?:really\s+)?like\s+(?:a |an |the )?$/.test(before))return false;
 if(term==='time'&&/\b(?:first|second|third|fourth|last|next|another|same|[2-9](?:nd|rd|th))\s+$/.test(before))return false;
 if(term==='watch'&&/^\s+(?:as|him|her|them|it|the|me|us|you)\b/.test(after))return false;
 return true;
}
export type ContextAnchor={id:string;title:string;wording:string[]};
export function contextualReflections(content:string){
 const text=normalize(content);
 const symbolic:string[]=[],spiritual:string[]=[],questions:string[]=[],anchors:ContextAnchor[]=[];
 // Select evidence and trigger the rule from the same match. Preserve offsets
 // when normalising curly apostrophes; display the original wording.
 const original=content.replace(/’/g,"'");
 const evidence=(pattern:RegExp,positiveOnly=false)=>{
  const re=new RegExp(pattern.source,pattern.flags.includes('g')?pattern.flags:pattern.flags+'g');
  for(const m of original.matchAll(re)){
   const index=m.index??0;
   const before=original.slice(Math.max(0,index-45),index).split(/[.!?;,\n]|\b(?:but|however)\b/i).pop()??'';
   if(positiveOnly&&/\b(?:not|never|no|nobody|no one|didn't|wasn't|weren't|hadn't)\b(?:\s+\w+){0,3}\s*$/i.test(before))continue;
   if(positiveOnly&&/\b(?:if|whether|wish(?:ed)?|imagined|pretended|as though|as if)\s*$/i.test(before))continue;
   if(m[0].length<=180)return {wording:content.slice(index,index+m[0].length),match:m};
  }
  return null;
 };
 const anchor=(id:string,title:string,wording:string[])=>{
  if(wording.length)anchors.push({id,title,wording:[...new Set(wording)]});
 };
 // Require both an explicit dream/waking contrast and a reported real-life loss.
 const lossDream=evidence(/\b(?:in (?:my|the) dream|while dreaming)\b[^.!?\n]{0,110}?\b(?:did(?:n't| not) (?:feel|seem) (?:as if|like) (?:he|she|they) (?:had (?:passed away|died)|was dead|were dead)|(?:was|were|felt) (?:still )?alive|as if (?:he|she|they) (?:was|were) (?:still )?alive)\b/i);
 const lossWaking=evidence(/\b(?:in real life|in waking life|in reality)\b[^.!?\n]{0,110}?\b(?:passed away|died|deceased|is dead|was dead)\b/i);
 const lossNegated=/\b(?:in real life|in waking life|in reality)\b[^.!?]{0,70}\b(?:not|never|hadn't|didn't|hasn't|wasn't)\b[^.!?]{0,35}\b(?:passed away|died|deceased|dead)\b/.test(text);
 if(lossDream&&lossWaking&&!lossNegated){
  anchor('loss','Dream and waking-life contrast',[lossDream.wording,lossWaking.wording]);
  symbolic.push('Your account contrasts a person’s presence in the dream with a death you report in waking life. If these refer to the same person, the contrast between dream presence and waking absence may matter more than isolated objects. You might explore how their behaviour, the familiar setting and your relationship fit together, without assuming how you felt.');
  spiritual.push('If your own spiritual outlook makes room for an ongoing bond with someone who has died, their presence may be a meaningful space for remembrance or contemplation. The dream itself cannot establish contact or a message; what you experienced and what it means to you can remain distinct.');
  questions.push('If these refer to the same person, what was it like to encounter them in the dream, knowing what you know on waking?');
 }
 const search=evidence(/\b(?:ran away|run away|running away|escaped)\b/i,true);
 const conceal=evidence(/\b(?:we|i)\s+(?:hid|were hiding|tried to hide)\s+(?:her|him|them|the child|the dog|someone)\b/i,true);
 const sought=evidence(/\b(?:looking for|searching for|trying to find)\s+(?:her|him|them|the child|the dog|someone)\b/i,true);
 if(search&&conceal&&sought){
  anchor('shelter','Escape, shelter and search',[search.wording,conceal.wording,sought.wording]);
  symbolic.push('Running away, hiding someone and a search are described in the same account. Rather than treating each place as a separate symbol, consider the tension between shelter, responsibility and other people’s choices. Were those actions connected in the way you remember?');
  spiritual.push('The search and concealment can offer a contemplative lens on care, sanctuary and boundaries: when does shelter support another person, and when does it restrict their freedom? The answer belongs to your experience, not a fixed spiritual rule.');
  questions.push('What were you hoping would happen when you hid someone, and how did the search change the scene?');
 }
 const observed=evidence(/\b(?:he|she|they|my (?:brother|sister|mother|father|mum|dad|friend|partner))\s+(?:looked|appeared|seemed)\s+(?:(?:very|really|quite|rather|extremely)\s+)?(stressed|worried|sad|afraid|withdrawn|relieved|angry|calm)\b/i,true);
 if(observed){
  anchor('observed','Another person’s apparent feeling',[observed.wording]);
  const feeling=observed.match[1]!.toLowerCase();
  symbolic.push('You describe someone else appearing '+feeling+'. That is an observation about a person in the scene, not necessarily your own emotion. Consider what you noticed in their behaviour and how you responded, if at all.');
  spiritual.push('The way you witnessed another person may be a useful focus for reflection on compassion, distance or presence. You do not need to assume you know what they were experiencing.');
  questions.push('How did you respond to the person you describe as appearing '+feeling+'?');
 }
 const silence=evidence(/\b(?:without saying (?:anything|a word)|said nothing|did not answer|didn't answer|never replied)\b/i,true);
 const departure=evidence(/\b(?:drove off|walked away|left the room|went away|departed)\b/i,true);
 if(silence&&departure){
  anchor('silence','Departure and silence',[departure.wording,silence.wording]);
  symbolic.push('Your account includes a departure and an absence of spoken response. The contrast between leaving and not communicating may be worth exploring, rather than assigning a motive to the person who left.');
  spiritual.push('Silence and departure can be contemplated as images of what remains unspoken or unfinished, without treating either as a hidden message.');
  questions.push('What, if anything, did you want to say or hear at that point in the scene?');
 }
 const contrast=evidence(/\bi (?:expected|thought|assumed)\s+([^.!?;\n]{3,80}?),?\s+but\s+([^.!?;\n]{3,80})/i,true);
 if(contrast){
  anchor('expectation','Expectation and what followed',[contrast.wording]);
  symbolic.push('You describe an expectation and a contrasting outcome. The difference between what you anticipated and what happened may be a useful part of the reading, especially if it changed your next action.');
  spiritual.push('The contrast between expectation and experience can be contemplated through openness and discernment, without assuming that the unexpected outcome was a lesson imposed from outside the dream.');
  questions.push('How did your response change when the scene did not match what you expected?');
 }
 // Directly described contrasts and attempted actions, not inferred motives.
 const blockedSpeech=evidence(/\bi (?:tried|wanted) to (?:speak|talk|shout|call out|say something)\s*,?\s*but\s+(?:i (?:couldn't|could not)(?: speak| talk| shout| say anything)?|no (?:sound|words) came out|my voice (?:wouldn't|would not) come out)\b/i,true);
 if(blockedSpeech){
  anchor('blocked-expression','Attempted expression and its limit',[blockedSpeech.wording]);
  symbolic.push('You describe wanting or trying to express something, followed by an inability to do so. The contrast between intention and what became possible may be more revealing than a dictionary meaning for the voice.');
  spiritual.push('The gap between intention and expression can be contemplated through inner attention, silence and personal agency. You do not need to interpret that silence as a message or an imposed restriction.');
  questions.push('What did you want to express, and what happened when you tried?');
 }
 const changedPlace=evidence(/\bi (?:recognised|recognized|knew) (?:the|this|that|my|our) (?:house|room|street|school|home|place)\s*,?\s*but\s+[^.!?;\n]{0,65}\b(?:looked different|had changed|was different|was unfamiliar|didn't look the same|did not look the same)\b/i,true);
 if(changedPlace){
  anchor('changed-place','Recognition and altered surroundings',[changedPlace.wording]);
  symbolic.push('You describe recognising a place while also noticing that it was different. Familiarity and unfamiliarity coexist here; what changed and what remained recognisable may be more important than the general symbolism of the setting.');
  spiritual.push('A familiar setting in an unfamiliar form can offer a contemplative image of continuity through change. Its personal associations matter more than assigning the place a universal spiritual significance.');
  questions.push('Which details made the place recognisable, and which differences mattered most?');
 }
 const association=evidence(/\b(?:it|this|that|the (?:place|house|room|scene|sound|smell|image|person|voice)) reminded me of [^.!?;\n]{3,110}/i,true);
 if(association){
  anchor('personal-association','An association you described',[association.wording]);
  symbolic.push('You explicitly connect an image or experience to another memory or association. Your own connection offers a starting point for understanding this scene that is more specific than a general dictionary definition.');
  spiritual.push('Your remembered association can be approached as an image of continuity between experiences, through your own spiritual or cultural framework. Its meaning remains yours to explore.');
  questions.push('What qualities or memories connect the image with the association you described?');
 }
 // The report distinguishes awareness from control. Neither is evidence
 // of an ability outside sleep, and the user need not have marked lucidity.
 const awareness=evidence(/\bi (?:knew|reali[sz]ed|became aware|recognised|recognized) (?:that )?i was dreaming\b/i,true);
 const limitedControl=evidence(/\bi (?:couldn't|could not|was unable to) (?:control|change|direct) (?:the dream|what happened|anything|the scene)\b/i,true);
 if(awareness&&limitedControl){
  anchor('awareness-without-control','Awareness and limited control',[awareness.wording,limitedControl.wording]);
  symbolic.push('You report recognising that you were dreaming while also describing limits on what you could change. Awareness and control are different experiences. Consider how you responded to that distinction in the scene.');
  spiritual.push('Recognising a dream without directing it can offer a contemplative focus on witnessing and agency: what is it like to be aware of an experience without having to control it? This is a reflection on your account, not a claim of an ability outside sleep.');
  questions.push('What changed in your experience once you knew you were dreaming, even if you could not direct the scene?');
 }
 const apparentWake=evidence(/\bi (?:thought|believed) (?:that )?i (?:had woken up|had awakened|was awake|woke up)\b/i,true);
 const stillDreaming=evidence(/\bi (?:reali[sz]ed|discovered|found out) (?:that )?i was (?:still dreaming|still in (?:a|the) dream)\b/i,true);
 if(apparentWake&&stillDreaming){
  anchor('apparent-awakening','Apparent awakening and recognition',[apparentWake.wording,stillDreaming.wording]);
  symbolic.push('You describe believing you had awakened and later recognising that you were still dreaming. That reported apparent awakening is a useful part of the narrative in its own right, rather than an ordinary change of location.');
  spiritual.push('The change from assumed waking to recognition may invite contemplation of how awareness shifts within experience. The account does not establish that waking reality is a dream.');
  questions.push('What detail helped you recognise that the apparent awakening was still part of the dream?');
 }
 const reversal=evidence(/\bi (?:wanted|intended|planned) to (?:leave|go|run|escape|hide|stay|follow|return|help|speak|fight|wait|enter)\b[^.!?;\n]{0,65}?\bbut\s+(?:i\s+)?(?:chose|decided)\s+(?:instead\s+)?to\s+[^.!?;\n]{2,65}/i,true);
 if(reversal){
  anchor('changed-intention','An intention and a different choice',[reversal.wording]);
  symbolic.push('You describe an intention followed by a different choice. That distinction offers a particular moment of agency to explore: what made one response more possible or appropriate than the other?');
  spiritual.push('A change of intention may be contemplated as an image of discernment and freedom to respond. It does not require an assumption that the choice was guided by an outside force.');
  questions.push('What mattered to you at the moment you chose differently from what you initially intended?');
 }
 const identity=evidence(/\b(?:i knew|i recognised|i recognized) (?:it was|that it was|he was|she was) (?:my (?:mother|father|mum|dad|brother|sister|friend|partner|grandmother|grandfather))\s*,?\s*but\s+[^.!?;\n]{0,65}\b(?:looked different|had a different face|didn't look like (?:himself|herself|them)|did not look like (?:himself|herself|them))\b/i,true);
 if(identity){
  anchor('changed-identity','Recognition despite a changed appearance',[identity.wording]);
  symbolic.push('You describe knowing who someone was even though their appearance differed. The distinction between recognition and appearance may matter more than a general dictionary meaning for the figure.');
  spiritual.push('You can contemplate recognition beyond appearance as an image of relationship or continuity, within your own understanding of consciousness. It is not proof of an identity outside the dream.');
  questions.push('What made the person recognisable to you despite the different appearance?');
 }
 if(recurringWording(content)){
  // The recurrence interpretation comes from explicit wording, not an inferred pattern.
  const recurrence=evidence(/\b(?:recurring dream|repeated dream|dream(?:t|ed) (?:this|that|it) over and over|same dream|dream repeated|kept dreaming|(?:second|third|fourth|[2-9](?:nd|rd|th)) time (?:that )?(?:i(?:'ve| have| had)?|i'd) (?:dreamt|dreamed|dreaming)|dream(?:t|ed) (?:this|that|it) again)\b/i,true);
  if(recurrence)anchor('recurrence','Reported repetition',[recurrence.wording]);
  questions.push('What stayed the same across these dreams, and what changed?');
 }
 const flight=embodiedFlight(content);
 if(flight){
  const form=flight.bird;
  anchor('embodied-flight','Flight in another form',[flight.wording]);
  symbolic.unshift('You see the world through the eyes of the '+form+(flight.place?' above '+flight.place:'')+'. What could you see from that height that you might have missed on the ground?');
  spiritual.unshift('You might imagine the '+form+' as a way of seeing familiar ground afresh. Did that wider view bring a sense of belonging, distance, or something else entirely?');
  questions.unshift('What did you notice first about having the body of the '+form+'?',flight.place?'Which part of '+flight.place+' drew your attention from above?':'What did it feel like to move through the air in that body?');
 }
 return {symbolic,spiritual,questions,anchors};
}

// Require the dreamer to take the form and perform the action in the same clause.
export function embodiedFlight(content:string){
 const speech=otherSpeechRanges(content);
 const pattern=/\bI\s+(became|turned into|transformed into|changed into|morphed into|shapeshifted into|was)\s+(?:an?|the)\s+((?:Haast(?:['’]s)?\s+|golden\s+|bald\s+|giant\s+|great\s+)?(?:eagle|owl|bird))\s*(?:,\s*(?:and\s+)?|and\s+|then\s+)(?:then\s+)?(?:I\s+)?(?:flew|soared)\b/gi;
 for(const m of content.matchAll(pattern)){
  const i=m.index??0;
  if(speech.some(([a,b])=>i>=a&&i<b))continue;
  const before=content.slice(Math.max(0,i-80),i);
  if(/\b(?:if|whether|wish(?:ed)?|imagin(?:e|ed)|pretend(?:ed)?|suppose|as though|as if|what if|denied|never said|did(?: not|n['’]t) say|(?:he|she|they) said)\s+(?:that\s+)?$/i.test(before))continue;
  if(/^\s+(?:off the handle|into a rage)\b/i.test(content.slice(i+m[0].length,i+m[0].length+30)))continue;
  const named=content.slice(i+m[0].length,i+m[0].length+100).match(/^\s+(?:over|across|above)\s+(?:the\s+)?(?:(?:whole|entire|length of the)\s+)?((?:North|South|Stewart|Great Barrier|Waiheke) Island)\b/i)?.[1];
  const place=named&&/^(?:north|south) /i.test(named)?'the '+named:named;
  return {index:i,wording:m[0],bird:m[2]!.replace(/\s+/g,' '),place,changed:m[1]!.toLowerCase()!=='was'};
 }
 return null;
}
