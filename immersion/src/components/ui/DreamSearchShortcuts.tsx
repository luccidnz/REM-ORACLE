import {useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {quickDreamFilters,queryHasToken,toggleQueryToken,hasUnclosedQueryQuote} from '@/core/map/dreamSearch';
import {colours,typography} from '@/theme/tokens';

export function DreamSearchShortcuts({query,onChange}:{query:string;onChange:(query:string)=>void}){
 const [open,setOpen]=useState(false);
 const incomplete=hasUnclosedQueryQuote(query);
 return <View style={styles.root}>
  <Pressable accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>setOpen(v=>!v)} style={styles.trigger}><Text style={styles.label}>{open?'Hide quick filters':'Search quick filters'}</Text><Text style={styles.label}>{open?'−':'+'}</Text></Pressable>
  {open?<View style={styles.options}>{quickDreamFilters.map(filter=>{
   const selected=queryHasToken(query,filter.token);
   return <Pressable key={filter.token} accessibilityRole="button" disabled={incomplete} accessibilityState={{selected,disabled:incomplete}} onPress={()=>onChange(toggleQueryToken(query,filter.token))} style={[styles.chip,selected&&styles.selected,incomplete&&{opacity:.5}]}><Text style={styles.label}>{filter.label}{selected?' · ✓':''}</Text></Pressable>;
  })}<Text style={styles.hint}>{incomplete?'Finish the quoted phrase before applying quick filters.':'Combine filters with your own words. Mood cues are symbolic language matches.'}</Text></View>:null}
 </View>;
}
const styles=StyleSheet.create({root:{gap:4},trigger:{minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:10},label:{...typography.caption,color:colours.violetBright},options:{flexDirection:'row',flexWrap:'wrap',gap:6,paddingBottom:6},chip:{minHeight:44,justifyContent:'center',paddingHorizontal:12,borderWidth:1,borderColor:colours.borderStrong,borderRadius:12},selected:{backgroundColor:'#302446',borderColor:colours.violetBright},hint:{...typography.caption,color:colours.textMuted,width:'100%'}});
