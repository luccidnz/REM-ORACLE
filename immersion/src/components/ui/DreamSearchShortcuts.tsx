import {useMemo,useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {signatureChoices,quickDreamFilters,queryHasToken,toggleQueryToken,hasUnclosedQueryQuote,selectDreamForm,selectDreamHue} from '@/core/map/dreamSearch';
import {MoodSeal} from '@/components/ui/MoodSeal';
import {orbAppearance,orbFamilies,orbFamilyLabels,orbPalette,orbPaletteNames} from '@/core/map/orbAppearance';
import {colours,typography} from '@/theme/tokens';

// Dim synthetic fallback for families with no in-scope matches.
const sampleIds:Partial<Record<(typeof orbFamilies)[number],string>>={};
for(let i=0;i<128&&Object.keys(sampleIds).length<orbFamilies.length;i++){
 const id='filter-specimen-'+i,family=orbAppearance(id).family;
 sampleIds[family]??=id;
}
export function DreamSearchShortcuts({query,onChange,search}:{search:(q:string)=>readonly {id:string}[];query:string;onChange:(query:string)=>void}){
 const [open,setOpen]=useState(false);
 const [huesOpen,setHuesOpen]=useState(false);
 const stats=useMemo(()=>open?signatureChoices(query,search):null,[open,query,search]);
 const incomplete=hasUnclosedQueryQuote(query);
 return <View style={styles.root}>
  <Pressable accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>setOpen(v=>!v)} style={styles.trigger}><Text style={styles.label}>{open?'Hide quick filters':'Search quick filters'}</Text><Text style={styles.label}>{open?'−':'+'}</Text></Pressable>
  {open?<View style={styles.options}>{quickDreamFilters.map(filter=>{
   const selected=queryHasToken(query,filter.token);
   return <Pressable key={filter.token} accessibilityRole="button" disabled={incomplete} accessibilityState={{selected,disabled:incomplete}} onPress={()=>onChange(toggleQueryToken(query,filter.token))} style={[styles.chip,selected&&styles.selected,incomplete&&{opacity:.5}]}><Text style={styles.label}>{filter.label}{selected?' · ✓':''}</Text></Pressable>;
  })}<Text style={styles.group}>ASTRAL SIGNATURE · FILTER BY FORM</Text>
  {stats?<View style={styles.summary}>
   <Text testID="signature-total" accessibilityLiveRegion="polite" style={styles.count}>{stats.total} {stats.total===1?'dream':'dreams'} match{stats.total===1?'es':''}</Text>
   {stats.active?<Pressable accessibilityRole="button" accessibilityLabel="Clear shape and colour" onPress={()=>onChange(stats.base)} style={styles.chip}><Text style={styles.label}>Clear shape and colour</Text></Pressable>:null}
   <Text style={styles.hint}>Counts update with your search. Each shape previews its first match. Dimmed shapes have no matches.</Text>
  </View>:null}{[null,...orbFamilies].map(family=>{
   const count=family?stats?.formCounts.get(family)??0:stats?.anyForm;
   const specimen=family?stats?.examples.get(family)??sampleIds[family]:undefined;
   const selected=family?queryHasToken(query,'form:'+family):!orbFamilies.some(f=>queryHasToken(query,'form:'+f));
   return <Pressable key={family??'any'} accessibilityRole="button" accessibilityHint={stats?String(count)+' matching dreams':undefined} accessibilityLabel={family?'Filter astral form '+orbFamilyLabels[family]:'Any astral form'} disabled={incomplete} accessibilityState={{selected,disabled:incomplete}} onPress={()=>onChange(selectDreamForm(query,family))} style={[styles.chip,family&&styles.formChip,selected&&styles.selected,incomplete&&{opacity:.5}]}>{specimen?<View style={{opacity:count?1:.38}}><MoodSeal dreamId={specimen} size={44}/></View>:null}<Text style={[styles.label,{flexShrink:1}]}>{family?orbFamilyLabels[family]:'Any form'}{stats?' · '+count:''}{selected?' · ✓':''}</Text></Pressable>;
  })}<Pressable accessibilityRole="button" accessibilityState={{expanded:huesOpen}} onPress={()=>setHuesOpen(v=>!v)} style={[styles.trigger,{width:'100%'}]}><Text style={styles.label}>{huesOpen?'Hide signature colours':'Filter signature colour'}</Text><Text style={styles.label}>{huesOpen?'−':'+'}</Text></Pressable>
  {huesOpen?<><Text style={styles.hint}>These are the map's assigned colours, not colours recorded in the dream.</Text><Pressable accessibilityRole="button" accessibilityLabel="Any signature colour" accessibilityHint={stats?stats.anyHue+' matching dreams':undefined} accessibilityState={{selected:!orbPaletteNames.some(p=>queryHasToken(query,'hue:'+p[0])),disabled:incomplete}} disabled={incomplete} onPress={()=>onChange(selectDreamHue(query,null))} style={styles.chip}><Text style={styles.label}>Any colour{stats?' · '+stats.anyHue:''}</Text></Pressable>{orbPaletteNames.map(([hue,label],i)=>{
   const selected=queryHasToken(query,'hue:'+hue);
   return <Pressable key={hue} accessibilityRole="button" accessibilityLabel={'Filter signature colour '+label} accessibilityHint={stats?(stats.hueCounts.get(hue)??0)+' matching dreams':undefined} accessibilityState={{selected,disabled:incomplete}} disabled={incomplete} onPress={()=>onChange(selectDreamHue(query,hue))} style={[styles.chip,styles.hue,selected&&styles.selected]}><View style={{width:14,height:14,borderRadius:4,backgroundColor:orbPalette[i]?.[0],borderWidth:1,borderColor:orbPalette[i]?.[1]}}/><Text style={[styles.label,{flexShrink:1}]}>{label}{stats?' · '+(stats.hueCounts.get(hue)??0):''}{selected?' · ✓':''}</Text></Pressable>;
  })}</>:null}<Text style={styles.hint}>{incomplete?'Finish the quoted phrase before applying quick filters.':'Combine filters with your own words. Mood cues are language-based scores; feeling and waking filters use explicitly reported words.'}</Text></View>:null}
 </View>;
}
const styles=StyleSheet.create({root:{gap:4},trigger:{minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:10},label:{...typography.caption,color:colours.violetBright},options:{flexDirection:'row',flexWrap:'wrap',gap:6,paddingBottom:6},chip:{minHeight:44,justifyContent:'center',paddingHorizontal:12,borderWidth:1,borderColor:colours.borderStrong,borderRadius:12},formChip:{flexDirection:'row',alignItems:'center',gap:6,maxWidth:'100%',paddingVertical:4},summary:{width:'100%',flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:6,paddingVertical:4},count:{...typography.bodyStrong,color:colours.cyan},hue:{maxWidth:'100%',flexDirection:'row',alignItems:'center',gap:6},selected:{backgroundColor:'#302446',borderColor:colours.violetBright},group:{...typography.overline,color:colours.textSoft,width:'100%',marginTop:8},hint:{...typography.caption,color:colours.textMuted,width:'100%'}});
