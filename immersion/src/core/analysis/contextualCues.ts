// Conservative wording-level context. No external model, history lookup or storage writes.
const normalize=(s:string)=>s.toLowerCase().replace(/[’]/g,"'").replace(/\s+/g,' ');
export function recurringWording(content:string):string|null{
 const text=normalize(content);
 const pattern=/\b(?:recurring dream|repeated dream|over and over|kept dreaming|same dream|dream repeated|(?:second|third|fourth|[2-9](?:nd|rd|th)) time (?:that )?(?:i(?:'ve| have| had)?|i'd) (?:dreamt|dreamed|dreaming)|dream(?:t|ed) (?:this|that|it) again)\b/g;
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
 // Match the original text separately so displayed excerpts remain verbatim.
 const anchor=(id:string,title:string,patterns:RegExp[])=>{
  const wording=[...new Set(patterns.flatMap(pattern=>{
   const found=content.match(pattern)?.[0];
   return found&&found.length<=180?[found]:[];
  }))];
  if(wording.length)anchors.push({id,title,wording});
 };
 // Require both an explicit dream/waking contrast and a reported real-life loss.
 const lossContrast=/\b(?:in (?:my|the) dream|while dreaming)\b[^.!?]{0,160}\b(?:did(?:n't| not) (?:feel|seem) (?:as if|like) (?:he|she|they) (?:had (?:passed away|died)|was dead|were dead)|(?:was|were|felt) (?:still )?alive|as if (?:he|she|they) (?:was|were) (?:still )?alive)\b/.test(text)
  &&/\b(?:in real life|in waking life|in reality)\b[^.!?]{0,110}\b(?:passed away|died|deceased|is dead|was dead)\b/.test(text)
  &&!/\b(?:in real life|in waking life|in reality)\b[^.!?]{0,70}\b(?:not|never|hadn't|didn't|hasn't|wasn't)\b[^.!?]{0,35}\b(?:passed away|died|deceased|dead)\b/.test(text);
 if(lossContrast){
  anchor('loss','Dream and waking-life contrast',[/\b(?:in (?:my|the) dream|while dreaming)\b[^.!?\n]{0,140}/i,/\b(?:in real life|in waking life|in reality)\b[^.!?\n]{0,110}/i]);
  symbolic.push('Your account contrasts a person’s presence in the dream with a death you report in waking life. The contrast between their dream presence and waking absence may matter more than isolated objects. You might explore how their behaviour, the familiar setting and your relationship fit together, without assuming how you felt.');
  spiritual.push('If your own spiritual outlook makes room for an ongoing bond with someone who has died, their presence may be a meaningful space for remembrance or contemplation. The dream itself cannot establish contact or a message; what you experienced and what it means to you can remain distinct.');
  questions.push('What was it like to encounter this person in the dream, knowing what you know on waking?');
 }
 const positive=(pattern:RegExp)=>[...text.matchAll(pattern)].some(m=>{
  const before=text.slice(Math.max(0,(m.index??0)-45),m.index).split(/[.!?;,]|\b(?:but|however)\b/).pop()??'';
  return !/\b(?:not|never|no|didn't|wasn't|weren't|hadn't)\b(?:\s+\w+){0,3}\s*$/.test(before);
 });
 const search=positive(/\b(?:ran away|run away|running away|escaped)\b/g);
 const conceal=positive(/\b(?:we|i)\s+(?:hid|were hiding|tried to hide)\s+(?:her|him|them|the child|the dog|someone)\b/g);
 const sought=positive(/\b(?:looking for|searching for|trying to find)\s+(?:her|him|them|the child|the dog|someone)\b/g);
 if(search&&conceal&&sought){
  anchor('shelter','Escape, shelter and search',[/\b(?:ran away|run away|running away|escaped)\b/i,/\b(?:we|i)\s+(?:hid|were hiding|tried to hide)\s+(?:her|him|them|the child|the dog|someone)\b/i,/\b(?:looking for|searching for|trying to find)\s+(?:her|him|them|the child|the dog|someone)\b/i]);
  symbolic.push('Running away, hiding someone and a search are described in the same account. Rather than treating each place as a separate symbol, consider the tension between shelter, responsibility and other people’s choices. Were those actions connected in the way you remember?');
  spiritual.push('The search and concealment can offer a contemplative lens on care, sanctuary and boundaries: when does shelter support another person, and when does it restrict their freedom? The answer belongs to your experience, not a fixed spiritual rule.');
  questions.push('What were you hoping would happen when you hid someone, and how did the search change the scene?');
 }
 const observed=/\b(?:he|she|they|my (?:brother|sister|mother|father|mum|dad|friend|partner))\s+(?:looked|appeared|seemed)\s+(stressed|worried|sad|afraid|withdrawn|relieved|angry|calm)\b/.exec(text);
 if(observed){
  anchor('observed','Another person’s apparent feeling',[/\b(?:he|she|they|my (?:brother|sister|mother|father|mum|dad|friend|partner))\s+(?:looked|appeared|seemed)\s+(?:stressed|worried|sad|afraid|withdrawn|relieved|angry|calm)\b/i]);
  const feeling=observed[1]!;
  symbolic.push('You describe someone else appearing '+feeling+'. That is an observation about a person in the scene, not necessarily your own emotion. Consider what you noticed in their behaviour and how you responded, if at all.');
  spiritual.push('The way you witnessed another person may be a useful focus for reflection on compassion, distance or presence. You do not need to assume you know what they were experiencing.');
  questions.push('How did you respond to the person you describe as appearing '+feeling+'?');
 }
 const silence=positive(/\b(?:without saying (?:anything|a word)|said nothing|did not answer|didn't answer|never replied)\b/g);
 const departure=positive(/\b(?:drove off|walked away|left the room|went away|departed)\b/g);
 if(silence&&departure){
  anchor('silence','Departure and silence',[/\b(?:without saying (?:anything|a word)|said nothing|did not answer|didn't answer|never replied)\b/i,/\b(?:drove off|walked away|left the room|went away|departed)\b/i]);
  symbolic.push('Your account includes a departure and an absence of spoken response. The contrast between leaving and not communicating may be worth exploring, rather than assigning a motive to the person who left.');
  spiritual.push('Silence and departure can be contemplated as images of what remains unspoken or unfinished, without treating either as a hidden message.');
  questions.push('What, if anything, did you want to say or hear at that point in the scene?');
 }
 const contrast=/\bi (?:expected|thought|assumed)\s+([^.!?;\n]{3,80}?),?\s+but\s+([^.!?;\n]{3,80})/i.exec(content);
 if(contrast&&!/\b(?:not|never)\s+(?:expected|thought|assumed)\b/i.test(contrast[0])){
  anchor('expectation','Expectation and what followed',[/\bi (?:expected|thought|assumed)\s+[^.!?;\n]{3,80}?,?\s+but\s+[^.!?;\n]{3,80}/i]);
  symbolic.push('You describe an expectation and a contrasting outcome. The difference between what you anticipated and what happened may be a useful part of the reading, especially if it changed your next action.');
  spiritual.push('The contrast between expectation and experience can be contemplated through openness and discernment, without assuming that the unexpected outcome was a lesson imposed from outside the dream.');
  questions.push('How did your response change when the scene did not match what you expected?');
 }
 if(recurringWording(content))questions.push('What stayed the same across these dreams, and what changed?');
 return {symbolic,spiritual,questions,anchors};
}
