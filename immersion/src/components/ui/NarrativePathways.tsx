import {useMemo,useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import {agencyLabels,agencyObservatory} from '@/core/analysis/narrativeLens';
import type {DreamRecord} from '@/core/models';
import {colours,typography} from '@/theme/tokens';
export function NarrativePathways({dreams}:{dreams:readonly DreamRecord[]}){
 const [page,setPage]=useState(0),[key,setKey]=useState<string|null>(null),[limit,setLimit]=useState(5);
 const data=useMemo(()=>agencyObservatory(dreams,page),[dreams,page]);
 const current=data.groups.find(g=>g.key===key);
 return <View testID="narrative-pathways" style={s.panel}>
 <LinearGradient pointerEvents="none" colors={['#182D36','#101C2B','#17152A']} style={StyleSheet.absoluteFill}/>
 <Text style={s.kicker}>THE DREAM OBSERVATORY · NARRATIVE</Text>
 <Text accessibilityRole="header" style={s.title}>Pathways of choice</Text>
 <Text style={s.body}>Explore moments when you explicitly described choosing, trying, struggling or managing to do something.</Text>
 <Text style={s.note}>{data.checked} of {data.total} dreams in this group. Counts describe matched wording, not your actual control or psychological traits.</Text>
 {data.lastPage>0?<View style={s.row}><Pressable accessibilityRole="button" disabled={data.pageIndex===0} onPress={()=>{setPage(data.pageIndex-1);setKey(null);}} style={[s.button,data.pageIndex===0&&{opacity:.45}]}><Text style={s.note}>Newer dreams</Text></Pressable><Pressable accessibilityRole="button" disabled={data.pageIndex===data.lastPage} onPress={()=>{setPage(data.pageIndex+1);setKey(null);}} style={[s.button,data.pageIndex===data.lastPage&&{opacity:.45}]}><Text style={s.note}>Older dreams</Text></Pressable></View>:null}
 {data.groups.length===0?<Text style={s.body}>No explicit first-person action phrases matched here. This does not mean agency was absent.</Text>:null}
 {data.groups.map(g=><Pressable accessibilityRole="button" accessibilityState={{selected:key===g.key}} key={g.key} onPress={()=>{setKey(k=>k===g.key?null:g.key);setLimit(5);}} style={[s.path,key===g.key&&{borderColor:'#96DDD6'}]}>
 <Text style={s.label}>{agencyLabels[g.from]}{g.to?' → '+agencyLabels[g.to]:''}</Text>
 <View style={s.row}><View style={s.track}><View style={[s.fill,{width:`${g.records.length/Math.max(1,data.checked)*100}%`}]}/></View><Text style={s.note}>{g.records.length} {g.records.length===1?'dream':'dreams'}</Text></View>
 </Pressable>)}
 {current?<View style={s.evidence}><Text style={s.kicker}>SUPPORTING WORDING · {current.records.length}</Text>{current.records.slice(0,limit).map(r=><Pressable key={r.id} accessibilityRole="button" accessibilityLabel={'Open original dream '+r.title} onPress={()=>router.push({pathname:'/dream/[id]',params:{id:r.id}})} style={s.entry}><Text style={s.label}>{r.title} ↗</Text><Text style={s.note}>{r.date}</Text>{r.wording.map((w,i)=><Text key={i} style={s.body}>“{w}”</Text>)}</Pressable>)}{current.records.length>limit?<Pressable accessibilityRole="button" style={s.button} onPress={()=>setLimit(n=>n+5)}><Text style={s.label}>Reveal more dreams</Text></Pressable>:null}<Text style={s.note}>What changes around these moments in different dreams? Text order alone does not prove that the actions were linked.</Text></View>:null}
 </View>;
}
const s=StyleSheet.create({
 panel:{overflow:'hidden',position:'relative',padding:16,gap:12,marginTop:18,borderRadius:18,borderWidth:1,borderColor:'#48656D'},
 kicker:{...typography.overline,color:'#9EDBD5'},title:{...typography.h2,color:colours.text},body:{...typography.body,color:colours.text},note:{...typography.caption,color:'#C0CCD7',lineHeight:20},
 row:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:8},button:{minHeight:44,padding:10,justifyContent:'center',borderWidth:1,borderColor:'#48656D',borderRadius:8},
 path:{minHeight:60,borderRadius:8,padding:10,gap:8,borderWidth:1,borderColor:'#3D4A60',backgroundColor:'#162333'},label:{...typography.bodyStrong,color:'#E6F4F0'},
 track:{flex:1,minWidth:70,height:4,backgroundColor:'#314757',borderRadius:2,overflow:'hidden'},fill:{height:4,backgroundColor:'#8DD9D2'},evidence:{gap:9,paddingTop:10,borderTopWidth:1,borderTopColor:'#48656D'},entry:{minHeight:52,gap:4,paddingVertical:10,borderBottomWidth:1,borderBottomColor:'#3D4A60'}
});
