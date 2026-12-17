import {useMemo,useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import type {DreamRecord} from '@/core/models';
import {feelingObservatory,type FeelingPhase} from '@/core/insights/renaissanceIndex';
import {colours,typography} from '@/theme/tokens';

const phases:Record<FeelingPhase,{label:string;colour:string;description:string}>={
 dream:{label:'Within the dream',colour:'#BBA9FF',description:'Explicitly located within dreaming'},
 waking:{label:'Upon waking',colour:'#F1C58C',description:'Explicitly located after waking'},
 unspecified:{label:'Time unclear',colour:'#81D9D4',description:'No explicit emotional timing'},
};
export function FeelingObservatory({dreams}:{dreams:readonly DreamRecord[]}){
 const data=useMemo(()=>feelingObservatory(dreams),[dreams]);
 const [phase,setPhase]=useState<FeelingPhase>('dream');
 const [selected,setSelected]=useState<string|null>(null);
 const [limit,setLimit]=useState(6);
 const [paired,setPaired]=useState(false);
 const current=data.phases.find(p=>p.phase===phase)!;
 const active=current.feelings.find(f=>f.feeling===selected);
 const activeIds=useMemo(()=>active?new Set(active.ids):null,[active]);
 const rows=useMemo(()=>paired?data.paired:data.rows.filter(r=>activeIds?activeIds.has(r.id):r.feelings[phase].length>0),[paired,data,activeIds,phase]);
 const visible=rows.slice(0,limit);
 const tone=phases[phase].colour;
 return <View testID="feeling-observatory" style={s.panel}>
  <LinearGradient pointerEvents="none" colors={['#101D31','#19223A','#101522']} style={StyleSheet.absoluteFill}/>
  <View style={s.heading}><View style={s.mark} accessible={false}/><Text style={s.eyebrow}>THE WAKING VEIL</Text></View>
  <Text accessibilityRole="header" style={s.title}>Emotional tides</Text>
  <Text style={s.body}>{data.reported} of {data.total} recorded dreams contain recognised first-person feeling wording.</Text>
  <Text style={s.small}>These are wording cues, not inferred feelings. A dream can appear in more than one tide; unclear timing is kept separate.</Text>
  <View style={s.tides}>
   {data.phases.map(p=><Pressable key={p.phase} accessibilityRole="button" accessibilityLabel={phases[p.phase].label+', '+p.count+' dreams'} accessibilityState={{selected:!paired&&phase===p.phase}} onPress={()=>{setPhase(p.phase);setSelected(null);setLimit(6);setPaired(false);}} style={[s.tide, !paired&&phase===p.phase&&{borderColor:phases[p.phase].colour}]}>
    <View style={s.tideRow}><View style={[s.glyph,{borderColor:phases[p.phase].colour}]} accessible={false}/><View style={s.flex}><Text style={s.label}>{phases[p.phase].label}</Text><Text style={s.small}>{phases[p.phase].description}</Text></View><Text style={[s.number,{color:phases[p.phase].colour}]}>{p.count}</Text></View>
    <View style={s.track} accessible={false}><View style={[s.fill,{width:`${100*p.count/Math.max(1,data.total)}%`,backgroundColor:phases[p.phase].colour}]}/></View>
   </Pressable>)}
  </View>
  <Pressable accessibilityRole="button" accessibilityState={{selected:paired}} onPress={()=>{setPaired(v=>!v);setSelected(null);setLimit(6);}} style={[s.bridge,paired&&{borderColor:'#F1C58C'}]}>
   <Text style={s.eyebrow}>BETWEEN WORLDS · {data.paired.length}</Text><Text style={s.label}>Compare dreaming and waking wording</Text><Text style={s.small}>Only entries with both explicitly located phases.</Text>
  </Pressable>
  {!paired&&current.feelings.length>0?<View style={s.chips}>{current.feelings.map(f=><Pressable key={f.feeling} accessibilityRole="button" accessibilityState={{selected:selected===f.feeling}} onPress={()=>{setSelected(v=>v===f.feeling?null:f.feeling);setLimit(6);}} style={[s.chip,selected===f.feeling&&{borderColor:tone}]}><Text style={[s.label,{color:tone}]}>{f.feeling} · {f.ids.length}</Text></Pressable>)}</View>:null}
  <Text style={s.eyebrow}>{paired?'PAIRED DREAMS':active?'TRACE · '+active.feeling.toUpperCase():'SUPPORTING DREAMS'} · {rows.length}</Text>
  {!rows.length?<Text style={s.body}>No recognised wording in this selection yet. Silence is not evidence of an absent emotion.</Text>:null}
  {visible.map(r=><Pressable key={r.id} accessibilityRole="button" accessibilityLabel={'Open original dream '+r.title} style={s.entry} onPress={()=>router.push(`/dream/${r.id}`)}>
   <Text style={s.label}>{r.title} ↗</Text><Text style={s.small}>{r.date}</Text>
   {(paired?(['dream','waking'] as const):([phase] as const)).map(p=><Text key={p} style={[s.body,{color:phases[p].colour}]}>{phases[p].label}: {r.feelings[p].join(' · ')}</Text>)}
  </Pressable>)}
  {rows.length>limit?<Pressable accessibilityRole="button" style={s.more} onPress={()=>setLimit(v=>v+6)}><Text style={s.label}>Reveal six more dreams →</Text></Pressable>:null}
  <Text style={s.small}>{paired?'What changes, if anything, between the dream and the moment you wake?':'When this feeling returns, what differs in the situation around it?'}</Text>
 </View>;
}
const s=StyleSheet.create({
 panel:{position:'relative',overflow:'hidden',borderRadius:20,borderWidth:1,borderColor:'#45556D',padding:16,gap:12,marginBottom:18},
 heading:{flexDirection:'row',alignItems:'center',gap:10},
 mark:{width:12,height:12,borderWidth:1,borderColor:'#81D9D4',transform:[{rotate:'45deg'}]},
 eyebrow:{...typography.caption,color:'#9FD7D8',letterSpacing:1},
 title:{...typography.bodyStrong,fontSize:26,lineHeight:34,color:'#F2F1FC'},
 body:{...typography.body,color:colours.text},small:{...typography.caption,color:'#BDC6DA',lineHeight:19},
 tides:{gap:8},tide:{minHeight:74,borderWidth:1,borderColor:'#3A4761',borderRadius:12,padding:12,gap:9},
 tideRow:{flexDirection:'row',alignItems:'center',gap:10},glyph:{width:14,height:14,borderWidth:2,borderRadius:7},flex:{flex:1,minWidth:0},
 label:{...typography.bodyStrong,color:'#F2F1FC'},number:{fontSize:22,fontWeight:'600'},track:{height:4,backgroundColor:'#303D55',borderRadius:2,overflow:'hidden'},fill:{height:4,borderRadius:2},
 bridge:{minHeight:60,padding:12,gap:4,borderWidth:1,borderColor:'#695D67',borderRadius:12,backgroundColor:'#252638'},
 chips:{flexDirection:'row',flexWrap:'wrap',gap:8},chip:{minHeight:44,paddingHorizontal:12,paddingVertical:8,justifyContent:'center',borderRadius:10,borderWidth:1,borderColor:'#45556D'},
 entry:{minHeight:52,borderTopWidth:1,borderTopColor:'#3A4761',paddingVertical:10,gap:3},more:{minHeight:44,justifyContent:'center'},
});
