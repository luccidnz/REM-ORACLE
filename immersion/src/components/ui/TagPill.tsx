import { StyleSheet, Text, View } from 'react-native';
import { colours, radius, spacing, typography } from '@/theme/tokens';

export function TagPill({ label, accent = colours.violetBright }: { label: string; accent?: string }) {
  return (
    <View style={[styles.pill, { borderColor: `${accent}66`, backgroundColor: `${accent}14` }]}>
      <Text style={[styles.text, { color: accent }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { paddingHorizontal: spacing.sm, paddingVertical: 5, borderRadius: radius.pill, borderWidth: 1 },
  text: { ...typography.caption, fontWeight: '500' },
});
