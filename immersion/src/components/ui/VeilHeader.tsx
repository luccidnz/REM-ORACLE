import type { PropsWithChildren } from 'react';
import { ImageBackground, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colours, radius, spacing, typography } from '@/theme/tokens';

export function VeilHeader({ title, body, children,compact=false }: PropsWithChildren<{ title: string; body?: string;compact?:boolean }>) {
  return (
    <ImageBackground source={require('../../../assets/branding/veil.jpg')} resizeMode="cover" style={styles.panel}>
      <LinearGradient colors={['rgba(8,10,23,0.92)', 'rgba(13,13,35,0.82)', 'rgba(10,13,34,0.38)']}
        start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      <View style={[styles.content,compact&&{padding:12,gap:3}]}>
        <Text accessibilityRole="header" style={[styles.title,compact&&{fontSize:24,lineHeight:30}]}>{title}</Text>
        {body ? <Text style={[styles.body,compact&&typography.caption]}>{body}</Text> : null}
        {children}
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  panel: { overflow: 'hidden', borderRadius: radius.lg, borderColor: colours.borderStrong, borderWidth: 1 },
  content: { padding: spacing.lg, gap: spacing.xs },
  title: { ...typography.h1, color: colours.text },
  body: { ...typography.body, color: colours.textSoft, maxWidth: 520 },
});
