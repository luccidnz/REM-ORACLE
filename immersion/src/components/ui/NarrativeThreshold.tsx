import {useMemo} from 'react';
import {StyleSheet,Text,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {agencyLabels,narrativeLens} from '@/core/analysis/narrativeLens';
import {colours,typography} from '@/theme/tokens';
export function NarrativeThreshold({content}:{content:string}){
 const lens=useMemo(()=>narrativeLens(content),[content]);
 if(!lens.reflection&&!lens.phaseQuestion)return null;
 return <View testID="narrative-threshold" style={s.root}>
 <LinearGradient pointerEvents="none" colors={['#243342','#141D2B','#151426']} style={StyleSheet.absoluteFill}/>
 <Text style={s.kicker}>THROUGH THE VEIL · YOUR ACCOUNT</Text>
 <Text accessibilityRole="header" style={s.title}>Moments of change</Text>
 {lens.reflection?<Text selectable style={s.body}>{lens.reflection}</Text>:null}
 {lens.agency.slice(0,4).map((c,i)=><View key={c.index+':'+i} style={s.row}><View style={s.rail}><View style={s.mark}/></View><View style={s.words}><Text style={s.kicker}>{agencyLabels[c.kind].toUpperCase()}</Text><Text selectable style={s.quote}>“{c.wording}”</Text></View></View>)}
 {lens.agency.length>4?<Text style={s.note}>Showing the first four explicit action phrases.</Text>:null}
 {lens.phaseQuestion?<Text selectable style={s.body}>{lens.phaseQuestion}</Text>:null}
 <Text style={s.note}>A reflection on your recorded words, not a conclusion about what happened or why.</Text>
 </View>;
}
const s=StyleSheet.create({
 root:{overflow:'hidden',position:'relative',padding:18,gap:12,borderRadius:18,borderWidth:1,borderColor:'#496571'},
 title:{...typography.h2,color:'#F2E9D8'},kicker:{...typography.overline,color:'#A7DCD4'},body:{...typography.body,color:colours.text,lineHeight:26},note:{...typography.caption,color:'#C3CDD9',lineHeight:20},
 row:{flexDirection:'row',gap:12},rail:{width:18,alignItems:'center',borderLeftWidth:1,borderLeftColor:'#537873'},mark:{width:9,height:9,borderWidth:1,borderColor:'#D9C196',transform:[{rotate:'45deg'}],marginTop:5},words:{flex:1,minWidth:0,gap:5},quote:{...typography.body,color:'#F0E7D6'}
});
