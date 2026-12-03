import type { PropsWithChildren } from 'react';
import { ImageBackground, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colours, radius, spacing, typography } from '@/theme/tokens';

export function VeilHeader({ title, body, children }: PropsWithChildren<{ title: string; body?: string }>) {
  return (
    <ImageBackground source={require('../../../assets/branding/veil.jpg')} resizeMode="cover" style={styles.panel}>
      <LinearGradient colors={['rgba(8,10,23,0.92)', 'rgba(13,13,35,0.82)', 'rgba(10,13,34,0.38)']}
        start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      <View style={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        {body ? <Text style={styles.body}>{body}</Text> : null}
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
