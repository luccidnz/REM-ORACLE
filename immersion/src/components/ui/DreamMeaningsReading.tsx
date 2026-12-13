import { useMemo,useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { GlassCard } from '@/components/ui/GlassCard';
import { interpretDreamMeanings,type MeaningEntry } from '@/core/analysis/dreamMeanings';
import { archetypalReadings,recordedMotifEchoes,type MotifRecord } from '@/core/analysis/dreamPatterns';
import { dreamNarrative } from '@/core/analysis/dreamNarrative';
import { colours,typography } from '@/theme/tokens';

export function MeaningCard({entry,evidence,spiritual=false}:{entry:MeaningEntry;evidence?:readonly string[];spiritual?:boolean}){
 return <GlassCard style={styles.card}><Text accessibilityRole="header" style={styles.title}>{entry.title}</Text>
 {evidence?.length?<Text style={styles.evidence}>Matched wording: {evidence.map(w=>'“'+w+'”').join(' · ')}</Text>:null}
 <Text selectable style={styles.body}>{spiritual?entry.spiritual:entry.symbolic}</Text>
 <Text style={styles.question}>{entry.question}</Text></GlassCard>;
}
export function DreamMeaningsReading({content,current,records}:{content:string;current?:MotifRecord;records?:readonly MotifRecord[]}){
 const reading=useMemo(()=>interpretDreamMeanings(content),[content]);
 const narrative=useMemo(()=>dreamNarrative(content),[content]);
 const [storyOpen,setStoryOpen]=useState(false);
 const [archetypesOpen,setArchetypesOpen]=useState(false);
 const [echoesOpen,setEchoesOpen]=useState(false);
 const archetypes=useMemo(()=>archetypalReadings(reading.matches),[reading]);
 const echoes=useMemo(()=>echoesOpen&&current&&records?recordedMotifEchoes(current,records):null,[echoesOpen,current,records]);
 const [spiritual,setSpiritual]=useState(false);
 const [expanded,setExpanded]=useState(false);
 const whole=spiritual?reading.spiritualTogether:reading.together;
 return <View testID="dream-meanings-reading" style={styles.root}>
 <Text accessibilityRole="header" style={styles.heading}>Dream Meanings</Text>
 <Text style={styles.note}>Explore the images in your dream through symbolic and spiritual lenses. These are possible interpretations, not fixed truths or predictions.</Text>
 {!reading.limited?<View style={styles.switcher}>{[false,true].map(value=><Pressable key={String(value)} accessibilityRole="button" accessibilityState={{selected:spiritual===value}} onPress={()=>setSpiritual(value)} style={[styles.button,spiritual===value&&styles.selected]}><Text style={styles.buttonText}>{value?'Spiritual lens':'Symbolic lens'}</Text></Pressable>)}</View>:null}
 {whole.length?<GlassCard strong style={styles.card}><Text style={styles.kicker}>THE DREAM AS A WHOLE</Text>{whole.map(p=><Text selectable key={p} style={styles.body}>{p}</Text>)}</GlassCard>:null}
 {narrative.beats.length>1||narrative.questions.length?<GlassCard style={styles.card}><Pressable accessibilityRole="button" accessibilityState={{expanded:storyOpen}} onPress={()=>setStoryOpen(v=>!v)} style={styles.storyToggle}><Text style={styles.title}>The dream's narrative</Text><Text style={styles.buttonText}>{storyOpen?'−':'+'}</Text></Pressable>{storyOpen?<View testID="dream-narrative" style={{gap:12}}><Text style={styles.note}>Selected excerpts in the order you wrote them, not a reconstruction of what happened.</Text>{narrative.beats.map(beat=><View key={beat.kind} style={{gap:4}}><Text style={styles.kicker}>{beat.kind==='opening'?'OPENING WORDS':beat.kind==='turning-point'?'POSSIBLE TURNING POINT':'CLOSING WORDS'}</Text><Text selectable style={styles.body}>{beat.excerpt}</Text></View>)}{narrative.waking.length?<Text style={styles.question}>On waking: {narrative.waking.join(' · ')}</Text>:null}{narrative.questions.map(q=><Text key={q} style={styles.question}>{q}</Text>)}</View>:null}</GlassCard>:null}
 {reading.reportedFeelings.length?<GlassCard style={styles.card}><Text style={styles.kicker}>FEELINGS YOU DESCRIBED</Text><View style={styles.switcher}>{reading.reportedFeelings.map(feeling=><View key={feeling} style={styles.feeling}><Text style={styles.feelingText}>{feeling}</Text></View>)}</View><Text style={styles.note}>Use your remembered feelings to weigh the possible meanings above. These words come from your account, not an emotion score.</Text></GlassCard>:null}
 {reading.limited?<GlassCard style={styles.card}><Text style={styles.body}>There aren't enough matched motifs for a specific dictionary reading yet. Your dream still matters. Explore a detail, colour, action or feeling in your own words, or browse the dictionary below.</Text></GlassCard>:<>
 {reading.matches.slice(0,expanded?reading.matches.length:4).map(m=><MeaningCard key={m.entry.id} entry={m.entry} evidence={m.evidence} spiritual={spiritual}/>)}
 {reading.matches.length>4?<Pressable accessibilityRole="button" accessibilityState={{expanded}} style={styles.button} onPress={()=>setExpanded(v=>!v)}><Text style={styles.buttonText}>{expanded?'Show fewer meanings':'Reveal all '+reading.matches.length+' matched meanings'}</Text></Pressable>:null}
 </>}
 {archetypes.length?<GlassCard style={styles.card}><Pressable accessibilityRole="button" accessibilityLabel="Explore archetypal patterns" accessibilityState={{expanded:archetypesOpen}} onPress={()=>setArchetypesOpen(v=>!v)} style={styles.storyToggle}><Text style={styles.title}>Archetypal patterns</Text><Text style={styles.buttonText}>{archetypesOpen?'−':'+'}</Text></Pressable>{archetypesOpen?<View testID="oracle-archetypes" style={{gap:12}}><Text style={styles.note}>Original archetypal metaphors suggested by combinations in this entry. They are not identities, personality labels or spiritual facts.</Text>{archetypes.map(role=><View key={role.id} style={styles.innerCard}><Text style={styles.kicker}>{role.title}</Text><Text style={styles.evidence}>Matched wording: {role.evidence.map(e=>'“'+e.wording+'”').join(' · ')}</Text><Text selectable style={styles.body}>{spiritual?role.spiritual:role.symbolic}</Text><Text style={styles.question}>{role.question}</Text></View>)}</View>:null}</GlassCard>:null}
 {current&&records&&records.some(r=>r.id!==current.id)&&!reading.limited?<GlassCard style={styles.card}><Pressable accessibilityRole="button" accessibilityLabel="Explore motifs across dreams" accessibilityState={{expanded:echoesOpen}} onPress={()=>setEchoesOpen(v=>!v)} style={styles.storyToggle}><Text style={styles.title}>Echoes across your dreams</Text><Text style={styles.buttonText}>{echoesOpen?'−':'+'}</Text></Pressable>{echoes?<View testID="oracle-motif-echoes" style={{gap:10}}><Text style={styles.note}>Compared with {echoes.checked} other saved {echoes.checked===1?'dream':'dreams'}{echoes.available>echoes.checked?' (the 60 most recently saved)':''}. Shared images are not proof of a recurring dream or a shared meaning.</Text>{echoes.motifs.length?echoes.motifs.slice(0,6).map(m=><View key={m.id} style={styles.innerCard}><Text style={styles.kicker}>{m.title} · {m.records.length} other {m.records.length===1?'dream':'dreams'}</Text>{m.records.slice(0,3).map(r=><Pressable key={r.id} accessibilityRole="button" accessibilityLabel={'Read motif echo '+r.title} onPress={()=>router.push({pathname:'/dream/[id]',params:{id:r.id}})} style={styles.button}><Text style={styles.buttonText}>{r.title||'Untitled dream'} →</Text></Pressable>)}{m.records.length>3?<Text style={styles.note}>And {m.records.length-3} more recorded {m.records.length-3===1?'dream':'dreams'}</Text>:null}</View>):<Text style={styles.body}>No shared dictionary motifs in the records compared. Each dream can still be meaningful on its own.</Text>}{echoes.motifs.length>6?<Text style={styles.note}>Showing the six most frequently shared motifs.</Text>:null}</View>:null}</GlassCard>:null}
 <Pressable accessibilityRole="button" onPress={()=>router.push('/dream-meanings')} style={styles.button}><Text style={styles.buttonText}>Browse dream dictionary →</Text></Pressable>
 <Text style={styles.note}>Generated privately from the words in this entry. No internet or changes to the saved dream are needed.</Text>
 </View>;
}
const styles=StyleSheet.create({
 innerCard:{gap:8,paddingTop:10,borderTopWidth:1,borderTopColor:colours.borderStrong},
 storyToggle:{minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
 feeling:{paddingHorizontal:10,paddingVertical:5,borderRadius:12,borderWidth:1,borderColor:colours.cyan,backgroundColor:'#112A35'},feelingText:{...typography.caption,color:colours.cyan},root:{gap:10,marginTop:24},heading:{...typography.h2,color:colours.text},title:{...typography.h3,color:colours.text},card:{padding:16,gap:8},kicker:{...typography.overline,color:colours.violetBright},body:{...typography.body,color:colours.text,lineHeight:25},question:{...typography.caption,color:colours.cyan,lineHeight:20},evidence:{...typography.caption,color:colours.textMuted},note:{...typography.caption,color:colours.textMuted,lineHeight:19},switcher:{flexDirection:'row',gap:8,flexWrap:'wrap'},button:{minHeight:44,paddingHorizontal:12,paddingVertical:8,justifyContent:'center',alignItems:'center',borderWidth:1,borderColor:colours.borderStrong,borderRadius:12,backgroundColor:'#18152B',flexShrink:1},selected:{backgroundColor:'#39264F',borderColor:colours.violetBright},buttonText:{...typography.bodyStrong,color:colours.violetBright,textAlign:'center'}
});