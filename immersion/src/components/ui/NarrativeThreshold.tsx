import {useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {agencyLabels,narrativeLens} from '@/core/analysis/narrativeLens';
import {colours,typography} from '@/theme/tokens';
export function NarrativeThreshold({lens}:{lens:ReturnType<typeof narrativeLens>}){
 const [expanded,setExpanded]=useState(false);
 if(!lens.reflection&&!lens.phaseQuestion)return null;
 return <View testID="narrative-threshold" style={s.root}>
 <LinearGradient pointerEvents="none" colors={['#243342','#141D2B','#151426']} style={StyleSheet.absoluteFill}/>
 <Text style={s.kicker}>THROUGH THE VEIL · YOUR ACCOUNT</Text>
 <Text accessibilityRole="header" style={s.title}>Moments of change</Text>
 {lens.reflection?<Text selectable style={s.body}>{lens.reflection}</Text>:null}
 {lens.agency.slice(0,expanded?12:4).map((c,i)=><View key={c.index+':'+i} style={s.row}><View style={s.rail}><View style={s.mark}/></View><View style={s.words}><Text style={s.kicker}>{agencyLabels[c.kind].toUpperCase()}</Text><Text selectable style={s.quote}>“{c.wording}”</Text></View></View>)}
 {lens.agency.length>4?<Pressable accessibilityRole="button" accessibilityState={{expanded}} onPress={()=>setExpanded(v=>!v)} style={s.toggle}><Text style={s.note}>{expanded?'Show first four phrases':'Reveal '+(lens.agency.length-4)+' more action phrases'}</Text><Text style={s.kicker}>{expanded?'−':'+'}</Text></Pressable>:null}
 {lens.phaseQuestion?<><View style={s.phasePanel}>{(['dream','waking'] as const).map(phase=><View key={phase} style={s.phase}><Text style={s.kicker}>{phase==='dream'?'WITHIN THE DREAM':'ON WAKING'}</Text><Text selectable style={s.quote}>{lens.phaseEvidence[phase].join(' · ')}</Text></View>)}</View><Text selectable style={s.body}>{lens.phaseQuestion}</Text></>:null}
 <Text style={s.note}>A reflection on your recorded words, not a conclusion about what happened or why.</Text>
 </View>;
}
const s=StyleSheet.create({
 root:{overflow:'hidden',position:'relative',padding:18,gap:12,borderRadius:18,borderWidth:1,borderColor:'#496571'},
 title:{...typography.h2,color:'#F2E9D8'},kicker:{...typography.overline,color:'#A7DCD4'},body:{...typography.body,color:colours.text,lineHeight:26},note:{...typography.caption,color:'#C3CDD9',lineHeight:20},
 phasePanel:{gap:8,padding:10,borderWidth:1,borderColor:'#537873',borderRadius:12},phase:{gap:5,padding:8,backgroundColor:'#152A34',borderRadius:8},
 toggle:{minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,paddingHorizontal:10,borderWidth:1,borderColor:'#537873',borderRadius:10},
 row:{flexDirection:'row',gap:12},rail:{width:18,alignItems:'center',borderLeftWidth:1,borderLeftColor:'#537873'},mark:{width:9,height:9,borderWidth:1,borderColor:'#D9C196',transform:[{rotate:'45deg'}],marginTop:5},words:{flex:1,minWidth:0,gap:5},quote:{...typography.body,color:'#F0E7D6'}
});
