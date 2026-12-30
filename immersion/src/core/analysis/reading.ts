import { embodiedFlight, contextualReflections } from './contextualCues.js';
import type { DreamDraft, DreamSymbol, EmotionScore } from '../models.js';
import { EMOTION_LEXICON, SYMBOL_RULES, THEME_LABELS } from './lexicons.js';

const recallGap = /\b(?:can(?:no|')t|could(?: no|n')t|don(?:'t|t)|do not|barely|hardly) (?:really |actually |quite )?(?:recall|remember)\b|\b(?:details? (?:are|were) (?:gone|hazy)|only (?:a |the )?feeling (?:remains|remained))\b/i;
const waking = /\b(?:wok(?:e|en)(?: up)?|on waking|as I awoke|waking up|when I awoke)\b/i;
const impression = /\b(?:weird|odd|eerie|unsettling|unsettled|disturbing|disturbed|fucked up|strange|peaceful|relieved|curious|happy|sad|uneasy|calm)\b/i;
const agencyCue=/\bI\s+(?:chose to|decided to|tried to|wanted to|could not|couldn't|was unable to|refused to|managed to)\s+([^.!?;,]{2,100})/i;
const actions = /\b(?:grabbed|grabbing|fought|stabbed|stabbing|ran|escaped|crossed|opened|found|fell|followed|turned|became|vanished|reached|realised|realized|noticed|climbed|jumped|heard|floated|landed)\b/i;
const embodied = /\b(?:(?:moving|reaching|kicking|swinging|motion|movement|gesture|doing it) in (?:real life|reality)|physically (?:moving|reaching|kicking|swinging)|physical (?:action|motion)|my (?:own )?(?:arm|arms|hand|hands|leg|legs|body) (?:was |were )?(?:still )?(?:moving|moved|reaching|kicking|swinging))\b/i;

// Waking impressions must follow a first-person waking cue and an explicit
// feeling phrase. Never borrow a feeling from another person or a negation.
export function wakingImpression(text:string){
 const normalised=text.replace(/[’]/g,"'");
 const clauses=normalised.split(/[.!?;]+/);
 for(const clause of clauses){
  const cue=clause.match(/\b(?:I\s+(?:woke(?: up)?|awoke)|(?:on waking|when I awoke|as I woke(?: up)?))\b/i);
  if(!cue)continue;
  const after=clause.slice((cue.index??0)+cue[0].length);
  const feeling=after.match(/^\s*,?\s*(?:and\s+)?(?:I\s+)?(?:felt|feel|feeling|was feeling)\s+(?:(?:very|really|quite|rather|deeply|so)\s+){0,3}/i);
  if(!feeling)continue;
  const phrase=after.slice(feeling[0].length);
  const match=phrase.match(impression);
  if(match&&match.index===0)return match[0].toLowerCase();
  const exact=Object.values(EMOTION_LEXICON).flat().sort((a,b)=>b.length-a.length).find(term=>phrase.toLowerCase().startsWith(term)&&!/[a-z]/i.test(phrase[term.length]??''));
  if(exact)return exact;
 }
 return undefined;
}

// An explicitly narrated expectation and contrast is a useful reflection
// anchor, not evidence that the dream predicts or reveals anything.
export function expectationContrast(text:string){
 for(const part of text.replace(/[’]/g,"'").split(/[.!?;]+/)){
  const match=part.match(/\bI\s+(?:expected|thought|assumed|believed)\s+([^,]{3,110}?),?\s+but\s+([^,]{3,110})/i);
  if(match?.[1]&&match[2])return {expected:match[1].trim(),contrast:match[2].trim()};
 }
 return null;
}

function evidenceName(symbol: DreamSymbol): string {
  return symbol.evidence[0] ?? symbol.label.toLowerCase();
}

function quote(words: string, limit = 16): string {
  const excerpt = words.trim().replace(/[.,!?;:]+$/, '').split(/\s+/);
  return '“' + excerpt.slice(0, limit).join(' ') + (excerpt.length > limit ? '…' : '') + '”';
}

function summariseScene(text: string, scenes: { part: string }[], symbols: DreamSymbol[], residual: string | undefined): string {
  const flight=embodiedFlight(text);
  if(flight){
    const form=flight.bird;
    const action=flight.changed?'took the form of':'were';
    const article=/^[aeiou]/i.test(form)?'an':'a';
    const scene='You '+action+' '+article+' '+form+(flight.place?' and flew over '+flight.place+'.':' and took flight.');
    return residual?scene+' On waking, you recall '+quote(residual)+'.':scene;
  }
  const wordCount = text.split(/\s+/).length;
  const anchors = symbols.slice(0, 2).map(evidenceName)
    .sort((a, b) => text.toLowerCase().indexOf(a) - text.toLowerCase().indexOf(b));
  if (wordCount < 55 && anchors.length) {
    const images = anchors.map(anchor => quote(anchor)).join(' and ');
    const scene = anchors.length === 1 ? `The image you recall is ${images}.` : `Two images stand out together, ${images}.`;
    return residual ? `${scene} On waking, the feeling you describe is ${quote(residual)}.` : scene;
  }
  const excerptLimit = Math.max(1, Math.min(12, Math.floor(wordCount * 0.35 / scenes.length)));
  const moments = scenes.map(scene => quote(scene.part, excerptLimit));
  return moments.length > 1 ? `You recall ${moments.join(' and ')}.` : `One detail stands out in your account, ${moments[0]}.`;
}

// Only quote emotions the dreamer explicitly reports in first person. Do not
// infer a chronological arc from lexicon counts or someone else's feelings.
export function explicitFeelingShift(text:string){
 const found:{word:string;key:string;index:number}[]=[];
 const cues=/\bI\s+(?:felt|feel|was feeling|became)\s+(?:(?:very|really|so|quite|deeply|extremely|rather|suddenly|surprisingly)\s+){0,3}(?=([a-z]+(?:\s+[a-z]+){0,2}))/gi;
 for(const m of text.matchAll(cues)){
  const preceding=text.slice(Math.max(0,(m.index??0)-64),m.index??0).split(/[.!?;\n]/).pop()??'';
  if(/\b(?:if|whether|wish(?:ed)?|imagined|pretended|as though|as if)\s*$/i.test(preceding))continue;
  if(/\b(?:he|she|they|someone|my (?:friend|partner|mother|father|mum|dad|brother|sister))\s+(?:said|told me|whispered|shouted)\s*(?:that\s+|[:,"“]\s*)?$/i.test(preceding))continue;
  const phrase=m[1]!.toLowerCase();
  const candidates=Object.entries(EMOTION_LEXICON).flatMap(([key,terms])=>terms.filter(term=>phrase===term||phrase.startsWith(term+' ')).map(word=>({word,key}))).sort((a,b)=>b.word.length-a.word.length);
  const first=candidates[0];
  if(first)found.push({...first,index:m.index??0});
 }
 const start=found[0],end=found.at(-1);
 return start&&end&&start.key!==end.key?{from:start.word,to:end.word}:null;
}

export function readNarrative(draft: DreamDraft, symbols: DreamSymbol[], emotions: EmotionScore[]) {
  const text = draft.content.replace(/[’]/g, "'").replace(/\s+/g, ' ').trim();
  const gap = recallGap.test(text);
  const woke = waking.test(text);
  const residual = wakingImpression(text);
  const moved = woke && embodied.test(text);
  const lowRecall = gap && symbols.length === 0 && !actions.test(text);
  const parts = text.split(/[.!?;,]+\s*|\s+(?:but|and then|and (?=(?:I|she|he|it|they|we)\b)|then(?= I\b))\s*/i)
    .map(s => s.trim().replace(/^(?:but |then )?(?:I (?:do )?remember (?:that |thinking that )?)/i, ''))
    .filter(Boolean);
  const evidence = symbols.flatMap(symbol => symbol.evidence);
  const ranked = parts.map((part, index) => ({
    part, index, score: (actions.test(part) ? 4 : 0) + (evidence.some(term => part.toLowerCase().includes(term)) ? 3 : 0)
      + (index === parts.length - 1 ? 1 : 0) - (recallGap.test(part) ? 6 : 0),
  })).sort((a, b) => b.score - a.score || a.index - b.index);
  const strongest = ranked[0]?.part ?? draft.title;
  const summary: string[] = [];
  const reflection: string[] = [];
  const prompts: string[] = [];

  if (lowRecall) {
    summary.push(residual ? `The events are hazy. What stayed with you on waking was the impression you describe as ${quote(residual)}.`
      : 'You remember having the dream, though the sequence of events is hard to recover.');
    reflection.push(residual ? `You could start with that word, ${quote(residual)}. It tells you something about how the memory landed, even with the scene itself out of reach.`
      : 'The gap in recall leaves the scene open. A sound, colour or bodily sensation may be easier to revisit than a sequence of events.');
    prompts.push(residual ? `When you say ${quote(residual)}, what part of that feeling stayed with you once you were awake?` : 'What is the smallest detail you can still place?');
  } else {
    const encounter = symbols.find(symbol => symbol.canonical === 'confrontation');
    const possession = symbols.find(symbol => symbol.canonical === 'possession');
    const blade = symbols.find(symbol => symbol.canonical === 'blade');
    const scenes = ranked.slice(0, 2).sort((a, b) => a.index - b.index);
    if (encounter && possession) {
      summary.push(`You describe someone who ${evidenceName(possession)} and a confrontation${blade ? ' involving a ' + evidenceName(blade) : ''}.`);
    } else {
      summary.push(summariseScene(text, scenes.length ? scenes : [{ part: strongest }], symbols, residual || undefined));
    }
    if (moved) {
      summary.push('You also describe a physical sensation or movement around waking.');
      reflection.push('The change from acting inside the scene to noticing your body as you woke gives the ending a second point of view.');
      prompts.push('What was the last thing you noticed inside the dream, and the first thing you noticed on waking?');
    }
    if (draft.isLucid) {
      const lateAwareness = /(?:aware|reali[sz]ed|knew).{0,50}(?:dreaming|a dream).{0,30}(?:at the end|just before|as I woke)/i.test(text);
      summary.push(lateAwareness ? 'You recognised the dream in its final moments.' : 'You marked this dream as lucid.');
      reflection.push('There is a difference between realising you are dreaming and choosing what happens next. Where did your awareness arrive in this scene?');
    }
    const shift=explicitFeelingShift(text);
    if(shift){
      reflection.push(`You explicitly describe feeling ${quote(shift.from)} and later in your account ${quote(shift.to)}. Rather than assigning the whole dream one feeling, consider whether the scenes connect those feelings.`);
      prompts.push(`Do you recall what connects feeling ${quote(shift.from)} and ${quote(shift.to)}?`);
    }
    const agency=text.match(agencyCue);
    if(agency&&agency[1]){
      const phrase=quote(agency[0],12);
      reflection.push(`Your account includes ${phrase}, which gives you a specific moment to revisit through the lens of choice or limitation. Was that how it felt in the dream?`);
      prompts.push(`What options seemed available to you in the moment you describe as ${phrase}?`);
    }
    const contrast=expectationContrast(text);
    if(contrast){
      reflection.push(`You describe an expectation, ${quote(contrast.expected,12)}, and a contrast, ${quote(contrast.contrast,12)}. That difference is worth exploring in your own terms, without assuming it has a universal meaning.`);
      prompts.push(`What changed between ${quote(contrast.expected,8)} and ${quote(contrast.contrast,8)}?`);
    }
    const context=contextualReflections(text);
    if(context.symbolic.length){
      reflection.unshift(...context.symbolic);
      prompts.unshift(...context.questions);
    }else if(context.questions.length){prompts.unshift(...context.questions);}
    const main = symbols[0];
    if (main && !context.symbolic.length) {
      const match = evidenceName(main);
      const theme = SYMBOL_RULES.find(rule => rule.canonical === main.canonical)?.themes[0];
      const second = symbols[1];
      if (main.canonical === 'confrontation' || main.canonical === 'possession') {
        reflection.push(`The language of the encounter, especially ${quote(match)}, draws attention to who could act and how quickly that changed. How did that balance feel from inside the dream?`);
      } else {
        reflection.push(`Your image of ${quote(match)} offers one way into the scene.` + (theme ? ` You might explore ${(THEME_LABELS[theme] ?? theme).toLowerCase()} if that fits what you remember.` : ''));
      }
      if (second && main.canonical !== 'confrontation' && main.canonical !== 'possession') {
        const secondTheme = SYMBOL_RULES.find(rule => rule.canonical === second.canonical)?.themes[0];
        const mainThemes=SYMBOL_RULES.find(rule=>rule.canonical===main.canonical)?.themes??[];
        const secondThemes=SYMBOL_RULES.find(rule=>rule.canonical===second.canonical)?.themes??[];
        const sharedTheme=mainThemes.find(key=>secondThemes.includes(key));
        const mainTerm=evidenceName(main),secondTerm=evidenceName(second);
        if(sharedTheme)reflection.push(`Both ${quote(mainTerm)} and ${quote(secondTerm)} can be explored through ${(THEME_LABELS[sharedTheme]??sharedTheme).toLowerCase()}, but only your own associations can tell whether that connection fits.`);
        else reflection.push(`Set ${quote(secondTerm)} beside it.`+(secondTheme?` Does ${(THEME_LABELS[secondTheme]??secondTheme).toLowerCase()} fit that image for you?`:' What do you associate with it?'));
      }
      prompts.push(`What stands out to you now about ${quote(match)}?`);
    } else if (!context.symbolic.length && !moved && !draft.isLucid && !agency) {
      reflection.push(`Start with the moment you described as ${quote(strongest)}. Which detail would you keep if the rest faded?`);
    }
    if(residual&&!moved&&!shift){
      reflection.push(`You describe waking with ${quote(residual)}. Compare that lingering impression with what you remember of the scene; they need not be the same.`);
      prompts.unshift(`Did ${quote(residual)} belong to the dream itself, to waking, or both?`);
    }
    if (!prompts.length) prompts.push('Which detail would you want to remember tomorrow?');
  }
  if(draft.isLucid&&lowRecall){summary.push('You marked this dream as lucid.');prompts.push('Do you remember the moment you knew you were dreaming, even if the scene is hazy?');}
  if (emotions[0] && !lowRecall) prompts.push(`Does ${emotions[0].key} fit how the dream felt to you, or would you give it another name?`);
  return { summary: summary.join(' '), interpretation: reflection.join(' '), reflectionPrompts: prompts.slice(0, 3) };
}
