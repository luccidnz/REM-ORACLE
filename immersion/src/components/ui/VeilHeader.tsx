import type { PropsWithChildren } from 'react';
import { ImageBackground, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colours, radius, spacing, typography } from '@/theme/tokens';

export function VeilHeader({ title, body, children,compact=false }: PropsWithChildren<{ title: string; body?: string;compact?:boolean }>) {
  return (
    <ImageBackground source={require('../../../assets/branding/veil.jpg')} resizeMode="cover" style={styles.panel}>
      <LinearGradient colors={['rgba(7,12,22,0.96)', 'rgba(12,19,31,0.78)', 'rgba(10,13,34,0.16)']}
        start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" accessible={false} style={styles.engraving}><View style={styles.engravingInner}/></View>
      <View style={[styles.content,compact&&{padding:12,gap:3}]}>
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
  content: { padding: spacing.lg, gap: spacing.xs },
  title: { ...typography.h1, color: colours.text },
  body: { ...typography.body, color: colours.textSoft, maxWidth: 520 },
});
