import { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { OracleButton } from '@/components/ui/OracleButton';
import { colours, radius, spacing, typography } from '@/theme/tokens';
import { useSettingsStore } from '@/stores/useSettingsStore';

const pages = [
  { title: 'Your dreams become a universe', body: 'Each dream takes shape as a unique sculpture. Follow the living threads between familiar faces, feelings and places; enter a dream through its portal.', accent: '#bba2fb', wash: '#25163e' },
  { title: 'Private by design', body: 'Your words and patterns stay in a vault on this device. Enable optional Vault Echo checkpoints in Settings and keep a free external JSON backup. Clearing browser or app storage can remove your dreams.', accent: '#95e5ce', wash: '#0e3436' },
  { title: 'Meaning without false certainty', body: 'Rediscover earlier dreams, compare recurring symbols and explore your own patterns. Their meaning is yours. A reflection is never a diagnosis or prediction.', accent: '#f3cf99', wash: '#40303e' },
] as const;

type Point = readonly [number, number];
const universe: readonly Point[] = [[22, 88], [59, 55], [113, 66], [158, 32], [207, 49], [186, 99], [113, 66]];
const reflection: readonly Point[] = [[18, 85], [66, 70], [105, 39], [152, 48], [201, 24]];
const echo: readonly Point[] = [[35, 99], [73, 91], [109, 63], [159, 73], [210, 52]];

function StarPath({ points, colour }: { points: readonly Point[]; colour: string }) {
  return <>{points.map(([x, y], i) => {
    const previous = points[i - 1];
    const dx = previous ? x - previous[0] : 0;
    const dy = previous ? y - previous[1] : 0;
    const length = Math.hypot(dx, dy);
    const size = i === 2 ? 10 : 5;
    return <View key={i} style={StyleSheet.absoluteFill} pointerEvents="none">
      {previous && <View style={{
        position: 'absolute', height: 1, width: length, left: x - dx / 2 - length / 2, top: y - dy / 2,
        backgroundColor: colour, opacity: 0.55, transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
      }} />}
      <View style={{ position: 'absolute', width: size + 8, height: size + 8, borderRadius: (size + 8) / 2,
        left: x - size / 2 - 4, top: y - size / 2 - 4, backgroundColor: colour, opacity: 0.14 }} />
      <View style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2,
        left: x - size / 2, top: y - size / 2, backgroundColor: colour }} />
    </View>;
  })}</>;
}

function ChapterArt({ index, height }: { index: number; height: number }) {
  const { wash, accent } = pages[index]!;
  return <View style={[styles.plate, { height, backgroundColor: wash }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Image source={require('../assets/branding/veil.jpg')} resizeMode="cover" accessible={false} style={styles.sky} />
    <LinearGradient colors={[`${wash}50`, `${wash}80`, '#0a0b19']} style={StyleSheet.absoluteFill} />
    <View style={styles.chart}>
      {index === 0 && <StarPath points={universe} colour={accent} />}
      {index === 1 && <>
        <View style={[styles.sealOrbit, { width: 146, height: 146, borderColor: '#95e5ce45' }]} />
        <View style={[styles.sealOrbit, { width: 114, height: 114, borderColor: '#95e5ce80' }]} />
        <Image source={require('../assets/branding/seal.png')} accessible={false} style={styles.seal} />
      </>}
      {index === 2 && <><StarPath points={echo} colour="#a89ccf" /><StarPath points={reflection} colour={accent} /></>}
    </View>
  </View>;
}

export default function OnboardingScreen() {
  const [index, setIndex] = useState(0);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const { height } = useWindowDimensions();
  const update = useSettingsStore((state) => state.update);
  const page = pages[index]!;
  const finish = async () => {
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    setError(false);
    try {
      await update('hasCompletedOnboarding', true);
      router.replace('/(tabs)/map');
    } catch {
      pending.current = false;
      setSaving(false);
      setError(true);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={[page.wash, '#080914', '#0e0e20']} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.sheet}>
          <View style={styles.mast}>
            <Text style={styles.brand}>REM ORACLE</Text>
            <Pressable accessibilityRole="button" disabled={saving} onPress={() => void finish()} style={styles.skip}>
              <Text style={styles.skipText}>Skip</Text>
            </Pressable>
          </View>
          <View style={styles.card}>
            <ChapterArt index={index} height={Math.min(288, Math.max(156, height * 0.28))} />
            <View style={styles.copy}>
              <View style={styles.progress}>
                <Text style={[styles.chapter, { color: page.accent }]}>Chapter {index + 1} of {pages.length}</Text>
                <View style={styles.rails}>{pages.map((item, i) => <View key={item.title} style={[styles.dash, i <= index && { backgroundColor: page.accent }]} />)}</View>
              </View>
              <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>{page.title}</Text>
              <Text style={styles.body}>{page.body}</Text>
            </View>
          </View>
          {error && <Text accessibilityRole="alert" style={styles.error}>The vault couldn’t save this step. Tap again to retry.</Text>}
          <OracleButton label={index === pages.length - 1 ? 'Enter REM ORACLE' : 'Continue'} loading={saving}
            onPress={() => index === pages.length - 1 ? void finish() : setIndex(index + 1)} />
          {index > 0 && <Pressable accessibilityRole="button" disabled={saving} onPress={() => setIndex(index - 1)} style={styles.back}>
            <Text style={styles.skipText}>Previous chapter</Text>
          </Pressable>}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#080914' },
  scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, paddingVertical: spacing.md },
  sheet: { width: '100%', maxWidth: 510, gap: 14 },
  mast: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { ...typography.overline, color: colours.text, letterSpacing: 3.4 },
  skip: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
  skipText: { ...typography.caption, color: '#d2cadf' },
  card: { overflow: 'hidden', borderRadius: radius.lg, borderWidth: 1, borderColor: '#494052', backgroundColor: '#0a0b19' },
  plate: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  sky: { ...StyleSheet.absoluteFill, width: '100%', height: '100%', opacity: 0.79 },
  chart: { width: 230, height: 120, alignItems: 'center', justifyContent: 'center' },
  sealOrbit: { position: 'absolute', borderWidth: 1, borderRadius: 100 },
  seal: { width: 96, height: 96 },
  copy: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, paddingTop: spacing.sm },
  progress: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  chapter: { ...typography.overline, textTransform: 'uppercase', fontSize: 10 },
  rails: { flexDirection: 'row', gap: 4 },
  dash: { width: 18, height: 2, backgroundColor: '#433f55' },
  title: { ...typography.display, color: colours.text, fontSize: 34, lineHeight: 39, marginTop: 10 },
  body: { ...typography.body, color: '#cbc4da', marginTop: 12 },
  back: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  error: { ...typography.caption, color: colours.danger },
});
