import {useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {quickDreamFilters,queryHasToken,toggleQueryToken,hasUnclosedQueryQuote,selectDreamForm} from '@/core/map/dreamSearch';
import {orbFamilies,orbFamilyLabels} from '@/core/map/orbAppearance';
import {colours,typography} from '@/theme/tokens';

export function DreamSearchShortcuts({query,onChange}:{query:string;onChange:(query:string)=>void}){
 const [open,setOpen]=useState(false);
 const incomplete=hasUnclosedQueryQuote(query);
 return <View style={styles.root}>
  <Pressable accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>setOpen(v=>!v)} style={styles.trigger}><Text style={styles.label}>{open?'Hide quick filters':'Search quick filters'}</Text><Text style={styles.label}>{open?'−':'+'}</Text></Pressable>
  {open?<View style={styles.options}>{quickDreamFilters.map(filter=>{
   const selected=queryHasToken(query,filter.token);
   return <Pressable key={filter.token} accessibilityRole="button" disabled={incomplete} accessibilityState={{selected,disabled:incomplete}} onPress={()=>onChange(toggleQueryToken(query,filter.token))} style={[styles.chip,selected&&styles.selected,incomplete&&{opacity:.5}]}><Text style={styles.label}>{filter.label}{selected?' · ✓':''}</Text></Pressable>;
  })}<Text style={styles.group}>ASTRAL SIGNATURE · FILTER BY FORM</Text>{[null,...orbFamilies].map(family=>{
   const selected=family?queryHasToken(query,'form:'+family):!orbFamilies.some(f=>queryHasToken(query,'form:'+f));
   return <Pressable key={family??'any'} accessibilityRole="button" accessibilityLabel={family?'Filter astral form '+orbFamilyLabels[family]:'Any astral form'} disabled={incomplete} accessibilityState={{selected,disabled:incomplete}} onPress={()=>onChange(selectDreamForm(query,family))} style={[styles.chip,selected&&styles.selected,incomplete&&{opacity:.5}]}><Text style={styles.label}>{family?orbFamilyLabels[family]:'Any form'}{selected?' · ✓':''}</Text></Pressable>;
  })}<Text style={styles.hint}>{incomplete?'Finish the quoted phrase before applying quick filters.':'Combine filters with your own words. Mood cues are symbolic language matches.'}</Text></View>:null}
 </View>;
}
const styles=StyleSheet.create({root:{gap:4},trigger:{minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:10},label:{...typography.caption,color:colours.violetBright},options:{flexDirection:'row',flexWrap:'wrap',gap:6,paddingBottom:6},chip:{minHeight:44,justifyContent:'center',paddingHorizontal:12,borderWidth:1,borderColor:colours.borderStrong,borderRadius:12},selected:{backgroundColor:'#302446',borderColor:colours.violetBright},group:{...typography.overline,color:colours.textSoft,width:'100%',marginTop:8},hint:{...typography.caption,color:colours.textMuted,width:'100%'}});
