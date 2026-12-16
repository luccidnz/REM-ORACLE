import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colours, radius } from '@/theme/tokens';

interface GlassCardProps extends PropsWithChildren {
  style?: StyleProp<ViewStyle>;
  strong?: boolean;
  gradient?: readonly [string,string,...string[]];
}

export function GlassCard({ children, style, strong = false, gradient }: GlassCardProps) {
  const layout=StyleSheet.flatten(style);
  return (
    <View style={[styles.shell, strong && styles.strong, style]}>
      {(strong||gradient) && <LinearGradient pointerEvents="none" colors={gradient??['#292338', '#141729', '#10212A']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
      <View style={{gap:layout?.gap,rowGap:layout?.rowGap,columnGap:layout?.columnGap}}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { overflow: 'hidden', borderRadius: radius.lg, borderWidth: 1, borderColor: colours.border,
    borderTopColor: '#45415A', backgroundColor: colours.surface },
  strong: { borderColor: colours.borderStrong, backgroundColor: colours.glassStrong },
});
