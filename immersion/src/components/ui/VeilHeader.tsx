import type { PropsWithChildren } from 'react';
import { ImageBackground, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colours, radius, spacing, typography } from '@/theme/tokens';

export function VeilHeader({ title, body, children,compact=false }: PropsWithChildren<{ title: string; body?: string;compact?:boolean }>) {
  const {width,fontScale}=useWindowDimensions();
  const tight=width<360||fontScale>1.3;
  return (
    <ImageBackground source={require('../../../assets/branding/veil.jpg')} resizeMode="cover" style={styles.panel}>
      <LinearGradient pointerEvents="none" colors={['rgba(7,12,22,0.96)', 'rgba(12,19,31,0.78)', 'rgba(10,13,34,0.16)']}
        start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" accessible={false} style={[styles.engraving,tight&&{opacity:.38}]}><View style={styles.engravingInner}/><View style={styles.engravingCore}/>{[0,1,2,3].map(i=><View key={i} style={[styles.starNotch,{transform:[{rotate:(i*90)+45+'deg'}]}]}/>)}</View>
      <View style={[styles.content,compact&&{padding:12,gap:3}]}>
        {!compact?<View accessible={false} style={styles.rule}><View style={styles.ruleDiamond}/><View style={styles.ruleLine}/></View>:null}
        <Text accessibilityRole="header" style={[styles.title,compact&&{fontSize:24,lineHeight:30}]}>{title}</Text>
        {body ? <Text style={[styles.body,compact&&typography.caption]}>{body}</Text> : null}
        {children}
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  panel: { overflow: 'hidden', borderRadius: radius.lg, borderColor: '#71664F', borderWidth: 1 },
  engraving:{position:'absolute',right:-18,top:-46,width:148,height:148,borderWidth:1,borderColor:'#B8A17E55',transform:[{rotate:'45deg'}],alignItems:'center',justifyContent:'center'},
  engravingInner:{width:104,height:104,borderWidth:1,borderColor:'#9AC8C444',transform:[{rotate:'18deg'}]},
  engravingCore:{position:'absolute',width:61,height:61,borderRadius:31,borderWidth:1,borderColor:'#D8BC8966'},
  starNotch:{position:'absolute',width:2,height:118,backgroundColor:'#B0D7CD24'},
  rule:{flexDirection:'row',alignItems:'center',gap:8,marginBottom:4},ruleDiamond:{width:7,height:7,borderWidth:1,borderColor:'#D8BC89',transform:[{rotate:'45deg'}]},ruleLine:{height:1,width:46,backgroundColor:'#D8BC8970'},
  content: { padding: spacing.lg, gap: spacing.xs },
  title: { ...typography.h1, color: colours.text },
  body: { ...typography.body, color: colours.textSoft, maxWidth: 520 },
});
