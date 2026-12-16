import {useMemo,useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {router} from 'expo-router';
import type {DreamRecord} from '@/core/models';
import {archaeology,compareDreams,organicDiscoveries,motifTimelines,describeDreamSpan} from '@/core/map/livingUniverse';
import {MoodSeal} from './MoodSeal';
import {orbAppearance,orbFamilyLabels,orbColourName} from '@/core/map/orbAppearance';
import {GlassCard} from './GlassCard';
import {colours,typography} from '@/theme/tokens';
export function ArchaeologyPanel({dreams,section='all'}:{dreams:DreamRecord[];section?:'all'|'archive'|'motifs'|'discoveries'}){
 const showArchive=section==='all'||section==='archive',showDiscoveries=section==='all'||section==='discoveries',showMotifs=section==='all'||section==='motifs';
 const data=useMemo(()=>archaeology(showArchive?dreams:[]),[dreams,showArchive]);
 const discoveries=useMemo(()=>showDiscoveries?organicDiscoveries(dreams):[],[dreams,showDiscoveries]);
 const timelines=useMemo(()=>showMotifs?motifTimelines(dreams):[],[dreams,showMotifs]);
 const [motifKey,setMotifKey]=useState<string|null>(null);
 const [motifCount,setMotifCount]=useState(6);
 const [entryCount,setEntryCount]=useState(6);
 const timeline=timelines.find(t=>t.key===motifKey);
 const [pairIndex,setPairIndex]=useState(0);
 const [limit,setLimit]=useState(8);
 const [earlierIndex,setEarlierIndex]=useState(0);
 const earlier=data.earlier[earlierIndex%Math.max(1,data.earlier.length)];
 const [expanded,setExpanded]=useState<string|null>(null);
 const pair=data.pairs[pairIndex%Math.max(1,data.pairs.length)];
 const comparison=pair?compareDreams(pair.first,pair.second):null;
 const lookup=useMemo(()=>new Map(dreams.map(d=>[d.id,d])),[dreams]);
 const open=(id:string)=>router.push(`/dream/${id}`);
 const row=(d:DreamRecord)=>{const a=orbAppearance(d.id);return <Pressable key={d.id} accessibilityRole="button" onPress={()=>open(d.id)} style={styles.row}><MoodSeal dreamId={d.id} size={42}/><View style={{flex:1}}><Text style={styles.label} numberOfLines={2}>{d.title}</Text><Text style={styles.sub}>{d.dreamDate} · {d.analysis.dominantMood}</Text><Text style={[styles.sub,{color:a.glow}]}>{orbFamilyLabels[a.family]} · {orbColourName(a.paletteIndex)}</Text></View><Text style={styles.arrow}>→</Text></Pressable>;};
 return <View>
 {(section==='all'||section==='archive')?<><Text style={styles.heading}>Dream Archaeology</Text>
 <GlassCard strong style={{padding:16}}><Text style={styles.label}>Unearth an earlier memory</Text><Text style={styles.sub}>Revisit older entries in your current insights window and trace recurring motifs through time.</Text>
 {earlier?<>{row(earlier)}{data.earlier.length>1?<Pressable accessibilityRole="button" onPress={()=>setEarlierIndex(i=>(i+1)%data.earlier.length)} style={styles.button}><Text style={styles.arrow}>Another earlier memory · {earlierIndex%data.earlier.length+1}/{data.earlier.length}</Text></Pressable>:null}</>:<Text style={styles.sub}>Record a dream to begin your archive.</Text>}
 {pair&&comparison?<View style={styles.compare}><View style={styles.top}><Text style={styles.label}>{pair.daysApart===0?'Echoes from the same day':`Echoes across ${Math.round(pair.daysApart)} ${Math.round(pair.daysApart)===1?'day':'days'}`}</Text>{data.pairs.length>1?<Pressable accessibilityRole="button" onPress={()=>setPairIndex(i=>(i+1)%data.pairs.length)} style={styles.button}><Text style={styles.arrow}>Next {pairIndex%data.pairs.length+1}/{data.pairs.length}</Text></Pressable>:null}</View>
 <View style={styles.echoJourney}>{row(pair.first)}<View style={styles.echoBridge}><View style={styles.echoLine}/><Text style={styles.echoTime}>{describeDreamSpan(pair.daysApart)} · {comparison.shared.length} shared motifs</Text><View style={styles.echoLine}/></View>{row(pair.second)}</View>
 <Text style={styles.kicker}>SHARED MOTIFS</Text><View style={styles.motifCloud}>{comparison.shared.map(m=><View key={m.key} style={styles.motifPill}><Text style={styles.motifText}>{m.label}</Text></View>)}</View>
 <Text style={styles.kicker}>EARLIER DREAM ONLY</Text><Text style={styles.sub}>{comparison.onlyA.map(m=>m.label).join(' · ')||'No additional matched motifs'}</Text>
 <Text style={styles.kicker}>LATER DREAM ONLY</Text><Text style={styles.sub}>{comparison.onlyB.map(m=>m.label).join(' · ')||'No additional matched motifs'}</Text>
 <Text style={[styles.sub,{marginTop:10}]}>What changed in your own experience of these motifs?</Text></View>:<Text style={[styles.sub,{marginTop:10}]}>A comparison appears when two entries share a recorded symbol or theme.</Text>}
 </GlassCard></>:null}
 {(section==='all'||section==='motifs')?<><Text style={styles.heading}>Motif Timelines</Text>
 <GlassCard style={{padding:14}}>
 <Text style={styles.sub}>Trace a returning image or theme across recorded dreams. Dates and mood labels reflect your entries and local analysis.</Text>
 {timelines.slice(0,motifCount).map(t=><Pressable accessibilityRole="button" accessibilityLabel={'Trace '+t.label} accessibilityState={{selected:t.key===motifKey}} key={t.key} onPress={()=>{setMotifKey(k=>k===t.key?null:t.key);setEntryCount(6);}} style={[styles.row,t.key===motifKey&&styles.selected]}><View style={styles.timelineMark}/><View style={{flex:1}}><Text style={styles.label}>{t.label}</Text><Text style={styles.sub}>{t.entries.length} dreams · {describeDreamSpan(t.daysApart)}</Text></View><Text style={styles.arrow}>{t.key===motifKey?'−':'+'}</Text></Pressable>)}
 {timelines.length>motifCount?<Pressable accessibilityRole="button" onPress={()=>setMotifCount(n=>n+6)} style={styles.button}><Text style={styles.arrow}>Reveal more motifs · {timelines.length-motifCount} remaining</Text></Pressable>:null}
 {!timelines.length?<Text style={styles.sub}>A timeline appears when a motif returns in another entry.</Text>:null}
 {timeline?<View style={styles.timelineDetail}>
 <Text style={styles.kicker}>TRACE · {timeline.label.toUpperCase()}</Text>
 <Text style={styles.sub}>{timeline.entries[0]?.dreamDate} → {timeline.entries.at(-1)?.dreamDate}</Text>
 <Text style={styles.sub}>Detected mood labels: {timeline.moods.join(' · ')}. These are wording cues, not measurements of your inner state.</Text>
 {timeline.entries.slice(0,entryCount).map(row)}
 {timeline.entries.length>entryCount?<Pressable accessibilityRole="button" onPress={()=>setEntryCount(n=>n+6)} style={styles.button}><Text style={styles.arrow}>Reveal 6 more entries</Text></Pressable>:null}
 <Text style={[styles.sub,{marginTop:10}]}>Does the same image feel different when you revisit it now?</Text>
 </View>:null}
 </GlassCard></>:null}
 {(section==='all'||section==='discoveries')?<><Text style={styles.heading}>Organic Discoveries</Text>
 <GlassCard style={{padding:14}}><Text style={styles.sub}>Quiet landmarks drawn from your entries. No points, streaks, or spiritual rankings.</Text>
 {discoveries.map(d=><View key={d.key}><Pressable accessibilityRole="button" accessibilityState={{expanded:expanded===d.key}} onPress={()=>{setLimit(8);setExpanded(e=>e===d.key?null:d.key);}} style={styles.row}><Text style={styles.star}>✧</Text><View style={{flex:1}}><Text style={styles.label}>{d.title}</Text><Text style={styles.sub}>{d.body}</Text></View><Text style={styles.arrow}>{expanded===d.key?'−':'+'}</Text></Pressable>{expanded===d.key?<>{d.ids.slice(0,limit).map(id=>lookup.get(id)).filter((x):x is DreamRecord=>Boolean(x)).map(row)}{d.ids.length>limit?<Pressable accessibilityRole="button" onPress={()=>setLimit(n=>n+8)} style={styles.button}><Text style={styles.arrow}>Reveal 8 more · {d.ids.length-limit} remaining</Text></Pressable>:null}</>:null}</View>)}
 {!discoveries.length?<Text style={styles.sub}>Your first entry creates the first landmark.</Text>:null}
 </GlassCard></>:null}</View>;
}
const styles=StyleSheet.create({echoJourney:{marginTop:10,padding:9,borderRadius:14,backgroundColor:'#151C30'},echoBridge:{flexDirection:'row',alignItems:'center',gap:7,paddingVertical:10},echoLine:{flex:1,height:1,backgroundColor:'#547B8D'},echoTime:{...typography.caption,color:colours.cyan,textAlign:'center',flexShrink:1},motifCloud:{flexDirection:'row',flexWrap:'wrap',gap:5},motifPill:{paddingVertical:6,paddingHorizontal:9,borderWidth:1,borderColor:'#376568',backgroundColor:'#162C37',borderRadius:12},motifText:{...typography.caption,color:colours.text},heading:{...typography.h3,color:colours.text,marginTop:24,marginBottom:10},label:{...typography.bodyStrong,color:colours.text},sub:{...typography.caption,color:colours.textMuted,lineHeight:19,marginTop:3},row:{flexDirection:'row',alignItems:'center',gap:10,minHeight:58,paddingVertical:9,borderBottomWidth:1,borderBottomColor:colours.border},arrow:{...typography.caption,color:colours.violetBright},compare:{marginTop:12,paddingTop:12,borderTopWidth:1,borderTopColor:colours.borderStrong},top:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8,justifyContent:'space-between'},button:{minHeight:44,justifyContent:'center',paddingHorizontal:10,borderRadius:10,borderWidth:1,borderColor:colours.border},kicker:{...typography.overline,color:colours.cyan,marginTop:12,marginBottom:4},star:{fontSize:23,color:colours.amber},timelineMark:{width:8,height:8,borderRadius:4,backgroundColor:colours.cyan},selected:{backgroundColor:'#241E36',borderRadius:8,paddingHorizontal:8},timelineDetail:{marginTop:12,padding:12,borderRadius:14,borderWidth:1,borderColor:colours.borderStrong,backgroundColor:'#12162A'}});
