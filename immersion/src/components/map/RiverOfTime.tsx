import {useMemo,useRef,useState} from 'react';
import {FlatList,Pressable,StyleSheet,Text,View} from 'react-native';
import type {DreamRecord} from '@/core/models';
import {riverOfTime} from '@/core/map/riverOfTime';
import {MoodSeal} from '@/components/ui/MoodSeal';
import {WebSafeIcon} from '@/components/ui/WebSafeIcon';
import {colours,typography} from '@/theme/tokens';
export function RiverOfTime({dreams,selectedId,onSelect}:{dreams:DreamRecord[];selectedId:string|null;onSelect:(d:DreamRecord)=>void}){
 const groups=useMemo(()=>riverOfTime(dreams),[dreams]);
 const [newestFirst,setNewestFirst]=useState(false);
 const entries=useMemo(()=>{
  const dated=newestFirst?groups.filter(g=>g.date!=='Unknown date').slice().reverse().concat(groups.filter(g=>g.date==='Unknown date')):groups;
  return dated.flatMap(g=>g.dreams.map((d,i)=>({d,first:i===0,date:g.date,gap:g.gap,count:g.dreams.length})));
 },[groups,newestFirst]);
 const list=useRef<FlatList<(typeof entries)[number]>>(null);
 const selectedIndex=entries.findIndex(e=>e.d.id===selectedId);
 const jump=(index:number)=>{if(index>=0&&index<entries.length)list.current?.scrollToIndex({index,animated:false,viewPosition:0});};
 return <FlatList ref={list} style={styles.root} contentContainerStyle={{padding:14,paddingBottom:20}} data={entries} keyExtractor={item=>item.d.id}
 onScrollToIndexFailed={({index,averageItemLength})=>{list.current?.scrollToOffset({offset:Math.max(0,index*averageItemLength),animated:false});}}
 ListHeaderComponent={<View style={{paddingBottom:14,gap:8}}><Text style={styles.title}>River of Time</Text><Text style={styles.meta}>{entries.length} dreams · {groups.filter(g=>g.date!=='Unknown date').length} recorded dates · actual gaps labelled.</Text>
 <View style={styles.controls}>{[false,true].map(reverse=><Pressable key={String(reverse)} accessibilityRole="button" accessibilityState={{selected:newestFirst===reverse}} onPress={()=>{setNewestFirst(reverse);list.current?.scrollToOffset({offset:0,animated:false});}} style={[styles.control,newestFirst===reverse&&styles.active]}><Text style={styles.meta}>{reverse?'Newest first':'Oldest first'}</Text></Pressable>)}
 {selectedIndex>=0?<Pressable accessibilityRole="button" onPress={()=>jump(selectedIndex)} style={styles.control}><Text style={styles.meta}>Find selected dream</Text></Pressable>:null}</View>
 <Text style={styles.meta}>Gaps refer to the preceding chronological date, regardless of display order.</Text></View>}
 renderItem={({item})=><View>
 {item.first?<View style={{paddingLeft:24,paddingVertical:8}}>{item.gap!==null?<Text style={styles.gap}>{item.gap===1?'1 day':item.gap+' days'} since previous recorded date</Text>:null}<Text style={styles.date}>{item.date} · {item.count} {item.count===1?'dream':'dreams'}</Text></View>:null}
 <Pressable accessibilityRole="button" accessibilityLabel={'Focus '+item.d.title} accessibilityState={{selected:selectedId===item.d.id}} onPress={()=>onSelect(item.d)} style={[styles.entry,selectedId===item.d.id&&styles.active]}><View style={styles.marker}/><MoodSeal dreamId={item.d.id} size={44}/><View style={{flex:1,minWidth:0}}><Text style={styles.name}>{item.d.title}</Text><Text style={styles.meta}>{item.d.isLucid?'Lucid · ':''}{item.d.analysis.dominantMood}</Text></View>{item.d.isPinned?<WebSafeIcon name="pin" size={16} color={colours.cyan}/>:null}{item.d.isFavourite?<WebSafeIcon name="star" size={16} color={colours.amber}/>:null}<Text style={styles.gap}>›</Text></Pressable></View>}/>
}
const styles=StyleSheet.create({root:{flex:1,backgroundColor:'#0A1020'},title:{...typography.h2,color:colours.text},meta:{...typography.caption,color:colours.textMuted},date:{...typography.bodyStrong,color:colours.cyan},gap:{...typography.caption,color:colours.violetBright},entry:{minHeight:64,flexDirection:'row',alignItems:'center',gap:9,padding:10,marginLeft:8,borderLeftWidth:2,borderColor:'#4D587B',backgroundColor:'#151A2C',marginBottom:5,borderTopRightRadius:12,borderBottomRightRadius:12},active:{backgroundColor:'#302749',borderColor:colours.cyan},marker:{width:7,height:7,borderRadius:4,backgroundColor:colours.cyan},name:{...typography.bodyStrong,color:colours.text},controls:{flexDirection:'row',flexWrap:'wrap',gap:6},control:{minHeight:44,justifyContent:'center',paddingHorizontal:12,borderWidth:1,borderColor:colours.border,borderRadius:12,backgroundColor:'#151A2C'}});
