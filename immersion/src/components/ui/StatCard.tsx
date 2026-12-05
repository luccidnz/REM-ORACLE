import { Pressable,StyleSheet, Text, View } from 'react-native';
import { GlassCard } from './GlassCard';
import { colours, spacing, typography } from '@/theme/tokens';

export function StatCard({ value, label, compact = false,onPress,accessibilityLabel }: { value: string | number; label: string; compact?: boolean;onPress?:()=>void;accessibilityLabel?:string }) {
  const card=(
    <GlassCard style={[styles.card, compact && styles.compact]}>
      <View style={styles.content}>
        <Text style={styles.value}>{value}</Text>
        <Text style={styles.label}>{label}{onPress?' ›':''}</Text>
      </View>
    </GlassCard>
  );
  return onPress?<Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel??label} onPress={onPress} style={{flex:1,minWidth:0,minHeight:44}}>{card}</Pressable>:card;
}

const styles = StyleSheet.create({
  card: { flex: 1 },
  compact: { minWidth: 80 },
  content: { alignItems: 'center', paddingVertical: spacing.md, paddingHorizontal: spacing.xs },
  value: { ...typography.h1, fontVariant: ['tabular-nums'], color: colours.lunar },
  label: { ...typography.caption, color: colours.textMuted, marginTop: spacing.xxs, textAlign: 'center' },
});
