import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSettingsStore } from '@/stores/useSettingsStore';
import * as Haptics from 'expo-haptics';
import { colours, gradients, radius, shadows, spacing, typography } from '@/theme/tokens';

interface OracleButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  secondary?: boolean;
  icon?: string;
  style?: ViewStyle;
}

export function OracleButton({ label, onPress, loading, disabled, secondary, icon, style }: OracleButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
      onPress={() => {
        if (useSettingsStore.getState().hapticsEnabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
        onPress();
      }}
      disabled={disabled || loading}
      style={({ pressed }) => [style, pressed && styles.pressed, (disabled || loading) && styles.disabled]}
    >
      {secondary ? (
        <View style={[styles.base, styles.secondary]}>{loading ? <ActivityIndicator color={colours.violetBright} /> : <Text style={styles.secondaryText}>{icon ? `${icon}  ` : ''}{label}</Text>}</View>
      ) : (
        <LinearGradient colors={gradients.oracle} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.base, shadows.glow]}>
          {loading ? <ActivityIndicator color={colours.white} /> : <Text style={styles.text}>{icon ? `${icon}  ` : ''}{label}</Text>}
        </LinearGradient>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 56, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg, paddingVertical: 12, borderWidth: 1, borderColor: colours.borderStrong },
  secondary: { backgroundColor: colours.surfaceRaised, borderWidth: 1, borderColor: colours.borderStrong },
  text: { ...typography.bodyStrong, color: colours.white, textAlign: 'center' },
  secondaryText: { ...typography.bodyStrong, color: colours.violetBright, textAlign: 'center' },
  pressed: { opacity: 0.84, transform: [{ scale: 0.985 }] },
  disabled: { opacity: 0.45 },
});
