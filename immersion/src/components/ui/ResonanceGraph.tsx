import {useMemo,useState} from 'react';
import {Pressable,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {relationshipLabel} from '@/core/map/observatoryEvidence';
import {resonanceNeighbourhood,type GraphRelation} from '@/core/map/resonanceGraph';
import {colours,typography} from '@/theme/tokens';
export function ResonanceGraph<T extends GraphRelation>({relationships,selected,onSelect,includeRules,onRules}:{relationships:readonly T[];selected:string|null;onSelect:(key:string)=>void;includeRules:boolean;onRules:()=>void}){
 const [focus,setFocus]=useState<string|null>(null);
 const [width,setWidth]=useState(280);
 const {fontScale}=useWindowDimensions();
 const spatial=width>=246&&fontScale<=1.2;
 const graph=useMemo(()=>resonanceNeighbourhood(relationships,focus,includeRules,4),[relationships,focus,includeRules]);
 const centre=graph.edges[0]?(graph.edges[0].a.key===graph.centre?graph.edges[0].a:graph.edges[0].b):null;
 const size=Math.min(Math.max(0,width-26),420),h=310,cx=size/2,cy=h/2;
 const positions=[{x:52,y:45},{x:size-52,y:45},{x:52,y:265},{x:size-52,y:265}];
 const chosen=graph.edges.find(r=>r.key===selected);
 return <View style={styles.root} onLayout={e=>setWidth(e.nativeEvent.layout.width)}>
 <View style={styles.top}><Text style={styles.heading}>Resonance field</Text><Pressable accessibilityRole="switch" accessibilityState={{checked:includeRules}} onPress={onRules} style={styles.control}><Text style={styles.small}>{includeRules?'Rule links on':'Rule links off'}</Text></Pressable></View>
 <Text style={styles.small}>Explore up to four recurring relationships around one motif. Tap an outer motif for evidence; use its focus action to explore further.</Text>
 {centre&&spatial?<View testID="resonance-spatial" style={{height:h,width:size,alignSelf:'center',position:'relative'}}>
 {graph.nodes.map((n,i)=>{const {x,y}=positions[i]!,dx=x-cx,dy=y-cy,length=Math.hypot(dx,dy);return <View key={n.edge.key} pointerEvents="none" style={{position:'absolute',width:length,height:selected===n.edge.key?3:1.5,left:cx+dx/2-length/2,top:cy+dy/2,transform:[{rotate:Math.atan2(dy,dx)*180/Math.PI+'deg'}],backgroundColor:n.edge.ruleLinked?'#C5A16D':'#65D7D0',opacity:selected===n.edge.key?1:.55}}/>;})}
 <View style={[styles.centre,{left:cx-48,top:cy-35}]}><Text style={styles.nodeName}>{centre.label}</Text><Text style={styles.small}>{centre.ids.size} dreams</Text></View>
 {graph.nodes.map((n,i)=>{const {x,y}=positions[i]!;return <Pressable testID={n.edge.ruleLinked?'resonance-rule-node':'resonance-observed-node'} key={n.edge.key} accessibilityRole="button" accessibilityLabel={'Explore relationship '+centre.label+' and '+n.motif.label} accessibilityState={{selected:selected===n.edge.key}} onPress={()=>onSelect(n.edge.key)} style={[styles.node,{left:x-49,top:y-32,borderColor:n.edge.ruleLinked?'#B59A70':'#559FAD'},selected===n.edge.key&&styles.active]}><Text numberOfLines={2} style={styles.nodeName}>{n.motif.label}</Text><Text style={styles.small}>{n.edge.count} shared</Text></Pressable>;})}
 </View>:centre?<View testID="resonance-linear" style={{gap:6,marginVertical:10}}><Text style={styles.heading}>{centre.label} · {centre.ids.size} dreams</Text>{graph.nodes.map(n=><Pressable testID={n.edge.ruleLinked?'resonance-rule-node':'resonance-observed-node'} key={n.edge.key} accessibilityRole="button" accessibilityLabel={'Explore relationship '+centre.label+' and '+n.motif.label} accessibilityState={{selected:selected===n.edge.key}} onPress={()=>onSelect(n.edge.key)} style={[styles.focus,{paddingVertical:8},selected===n.edge.key&&styles.active]}><Text style={styles.nodeName}>{n.motif.label}</Text><Text style={styles.small}>{n.edge.count} shared · {relationshipLabel(n.edge)}</Text></Pressable>)}</View>:<Text style={styles.empty}>No matching recurring relationships.</Text>}
 {chosen?<View style={styles.evidence}><Text style={styles.heading}>{chosen.a.label} ↔ {chosen.b.label}</Text><Text style={styles.small}>{chosen.count} shared dreams · {relationshipLabel(chosen)}. Supporting entries are expanded in the evidence list below.</Text></View>:null}
 {graph.nodes.map(n=><Pressable key={'focus:'+n.edge.key} accessibilityRole="button" onPress={()=>{setFocus(n.motif.key);onSelect('');}} style={styles.focus}><Text style={styles.small}>Focus {n.motif.label} →</Text></Pressable>)}
 <Text style={styles.small}>Teal: observed co-occurrence · gold: direct or shared rule dependency. All eligible relationships remain available in the evidence list.</Text>
 </View>;
}
const styles=StyleSheet.create({evidence:{padding:10,marginBottom:8,borderRadius:10,backgroundColor:'#203849'},root:{padding:12,backgroundColor:'#101729',borderRadius:18,borderWidth:1,borderColor:'#36455F',marginBottom:12},top:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:6},heading:{...typography.h3,color:colours.text},small:{...typography.caption,color:colours.textMuted},control:{minHeight:44,justifyContent:'center',paddingHorizontal:9,borderWidth:1,borderColor:colours.border,borderRadius:12},node:{position:'absolute',width:98,minHeight:64,borderRadius:16,borderWidth:1,backgroundColor:'#182536',justifyContent:'center',alignItems:'center',padding:5},centre:{position:'absolute',width:96,minHeight:70,borderRadius:22,borderWidth:2,borderColor:colours.cyan,backgroundColor:'#203849',justifyContent:'center',alignItems:'center',padding:6},nodeName:{...typography.caption,color:colours.text,textAlign:'center',fontWeight:'600'},active:{backgroundColor:'#355264',borderWidth:2},focus:{minHeight:44,justifyContent:'center',borderTopWidth:1,borderColor:colours.border},empty:{...typography.body,color:colours.textMuted,paddingVertical:18}});
