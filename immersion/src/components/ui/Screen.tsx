import type { PropsWithChildren, ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MAP_THEMES } from '@/components/map/theme';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { colours } from '@/theme/tokens';

interface ScreenProps extends PropsWithChildren {
  scroll?: boolean;
  header?: ReactNode;
  contentStyle?: ViewStyle;
}

export function Screen({ children, scroll = true, header, contentStyle }: ScreenProps) {
  const theme = useSettingsStore((s) => MAP_THEMES[s.mapTheme] && (s.tier === 'pro' || !MAP_THEMES[s.mapTheme].premium) ? MAP_THEMES[s.mapTheme] : MAP_THEMES.oracle);
  const content = <View style={[styles.content, contentStyle]}>{children}</View>;
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <LinearGradient pointerEvents="none" colors={[`${theme.primaryNebula}64`, theme.background, `${theme.secondaryNebula}36`]} locations={[0, 0.5, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {header}
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>{content}</ScrollView> : content}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colours.void },
  scroll: { flexGrow: 1, paddingBottom: 132 },
  content: { flex: 1, width: '100%', maxWidth: 820, alignSelf: 'center', paddingHorizontal: 20 },
});
