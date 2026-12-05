import type { PropsWithChildren, ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSegments } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { colours } from '@/theme/tokens';

interface ScreenProps extends PropsWithChildren {
  scroll?: boolean;
  header?: ReactNode;
  contentStyle?: ViewStyle;
}

export function Screen({ children, scroll = true, header, contentStyle }: ScreenProps) {
  // Tab navigator already reserves its bottom inset. Standalone screens do not.
  const segments=useSegments();
  const inTabs=segments.some(segment=>String(segment)==='(tabs)');
  const content = <View style={[styles.content, contentStyle]}>{children}</View>;
  return (
    <SafeAreaView style={styles.safe} edges={inTabs?['top','left','right']:['top','bottom','left','right']}>
      <LinearGradient pointerEvents="none" colors={['#141426', '#0D1020', '#15182A']} locations={[0, 0.5, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {header}
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>{content}</ScrollView> : content}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colours.void },
  scroll: { flexGrow: 1, paddingBottom: 24 },
  content: { flex: 1, width: '100%', maxWidth: 820, alignSelf: 'center', paddingHorizontal: 20 },
});
