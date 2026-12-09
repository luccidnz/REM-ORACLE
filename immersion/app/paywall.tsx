import { useRef,useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { WebSafeIcon } from '@/components/ui/WebSafeIcon';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GlassCard } from '@/components/ui/GlassCard';
import { OracleButton } from '@/components/ui/OracleButton';
import { DevelopmentBillingProvider } from '@/services/billing/DevelopmentBillingProvider';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { colours, radius, typography } from '@/theme/tokens';
import { TESTER_TOOLS_ENABLED } from '@/config/runtimeProfile';
import { OracleAlert } from '@/services/ui/OracleAlert';

const features = [
  ['planet-outline', 'An unlimited journal', 'Keep recording beyond the free vault’s 18 dreams.'],
  ['git-network-outline', 'Deeper pattern linking', 'Trace recurring motifs and archaeology comparisons across your full history.'],
  ['time-outline', 'Timeline travel', 'Explore your orbs through different windows of time.'],
  ['sparkles-outline', 'Three more atmospheres', 'Enter Aurora Temple, Black Mirror and Ember Gate.'],
  ['mic-outline', 'Unlimited voice notes', 'Keep a private recording with each dream on this device.'],
] as const;

export default function PaywallScreen() {
  const [selected, setSelected] = useState<'yearly' | 'monthly'>('yearly');
  const [loading, setLoading] = useState(false);
  const purchaseLock=useRef(false);
  const update = useSettingsStore((state) => state.update);

  const purchase = async () => {
    if(purchaseLock.current)return;
    if (!TESTER_TOOLS_ENABLED) {
      OracleAlert.alert('Store setup required', 'The interface and entitlement boundary are ready. Live purchase activation requires the final Play Console/App Store product IDs and signed receipt verification before release.');
      return;
    }
    purchaseLock.current=true;setLoading(true);
    try {
      const billing = new DevelopmentBillingProvider();
      await billing.initialise();
      await billing.purchase(selected === 'yearly' ? 'rem_oracle_pro_yearly' : 'rem_oracle_pro_monthly');
      await update('tier', 'pro');
      OracleAlert.alert('Pro constellation unlocked', 'Development entitlement enabled on this device.', [{ text: 'Enter the map', onPress: () => router.replace('/(tabs)/map') }]);
    } catch (error) {
      OracleAlert.alert('Unlock unavailable', error instanceof Error ? error.message : 'Your Pro entitlement could not be saved.');
    } finally {
      purchaseLock.current=false;setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <LinearGradient colors={['#100328', '#070616', '#03030A']} style={StyleSheet.absoluteFill} />
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close Pro" style={styles.close} onPress={() => router.back()}><WebSafeIcon name="close" size={28} color={colours.text} /></Pressable>
        <Text style={styles.brand}>REM ORACLE PRO</Text>
        <View style={styles.close} />
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Image accessible={false} source={require('../assets/branding/veil.jpg')} resizeMode="cover" style={styles.art} />
          <LinearGradient colors={['rgba(12,10,23,0.18)', 'rgba(15,12,29,0.82)', '#100D1B']} style={StyleSheet.absoluteFill} />
          <View style={styles.sealRim}>
            <Image accessible={false} source={require('../assets/branding/seal.png')} style={styles.seal} />
          </View>
          <Text style={styles.title}>The full constellation</Text>
          <Text style={styles.subtitle}>Return to a symbol you saw last winter. Follow its thread through every dream since.</Text>
        </View>

        <GlassCard style={styles.featureCard} strong>
          {features.map(([icon, title, body], index) => (
            <View key={title} style={[styles.feature, index > 0 && styles.divider]}>
              <View style={styles.featureIcon}><WebSafeIcon name={icon} size={21} color={colours.amber} /></View>
              <View style={{ flex: 1 }}><Text style={styles.featureTitle}>{title}</Text><Text style={styles.featureBody}>{body}</Text></View>
            </View>
          ))}
        </GlassCard>

        <Text style={styles.terms}>Basic JSON dream backups are free for everyone. Pro expands your exploration, not ownership of your dreams.</Text>
        <View style={styles.plans}>
          <PlanCard selected={selected === 'yearly'} title="Yearly" onPress={() => setSelected('yearly')} />
          <PlanCard selected={selected === 'monthly'} title="Monthly" onPress={() => setSelected('monthly')} />
        </View>
        <OracleButton label={TESTER_TOOLS_ENABLED ? 'Unlock Pro for testing' : 'Check store availability'} onPress={() => { void purchase(); }} loading={loading} style={styles.button} />
        <Pressable accessibilityRole="button" onPress={() => OracleAlert.alert('Restore purchases', 'Store restoration is wired at the billing boundary and becomes active once production product IDs and verification are configured.')}><Text style={styles.restore}>RESTORE PURCHASES</Text></Pressable>
        <Text style={styles.terms}>{TESTER_TOOLS_ENABLED ? 'Tester access applies on this device. No payment is taken.' : 'Store purchases are awaiting activation. Your free vault remains available.'}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function PlanCard({ selected, title, onPress }: { selected: boolean; title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityLabel={title} accessibilityState={{ checked: selected }} onPress={onPress} style={[styles.plan, selected && styles.planSelected]}>
      <View style={[styles.radio, selected && styles.radioSelected]}>{selected ? <View style={styles.radioCore} /> : null}</View>
      <View style={{ flex: 1 }}><Text style={styles.planTitle}>{title}</Text></View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colours.void },
  header: { height: 66, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 },
  close: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  brand: { ...typography.overline, color: colours.amber, letterSpacing: 2.2 },
  content: { width: '100%', maxWidth: 700, alignSelf: 'center', paddingHorizontal: 18, paddingBottom: 36 },
  hero: { alignItems: 'center', overflow: 'hidden', paddingHorizontal: 18, paddingVertical: 24, borderRadius: radius.lg, borderWidth: 1, borderColor: '#715C44', backgroundColor: '#191721' },
  art: { position: 'absolute', width: '100%', height: '100%', top: 0, opacity: 0.8 },
  sealRim: { width: 82, height: 82, borderRadius: 41, borderWidth: 1, borderColor: '#8C7253', backgroundColor: 'rgba(12,11,26,0.65)', alignItems: 'center', justifyContent: 'center' },
  seal: { width: 66, height: 66 },
  title: { ...typography.h1, color: '#FFF0D7', textAlign: 'center', marginTop: 14 },
  subtitle: { ...typography.body, maxWidth: 400, color: '#CDC6D1', textAlign: 'center', marginTop: 8 },
  plans: { gap: 8, marginTop: 18, flexDirection: 'row', flexWrap: 'wrap' },
  plan: { flexBasis: 135, flexGrow: 1, minHeight: 70, borderRadius: radius.md, borderWidth: 1, borderColor: colours.border, backgroundColor: colours.surfaceRaised, flexDirection: 'row', alignItems: 'center', padding: 12, gap: 9 },
  planSelected: { borderColor: '#AF8C61', backgroundColor: '#28212C' },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colours.textFaint, alignItems: 'center', justifyContent: 'center' },
  radioSelected: { borderColor: colours.amber },
  radioCore: { width: 10, height: 10, borderRadius: 5, backgroundColor: colours.amber },
  planTitle: { ...typography.bodyStrong, color: colours.text },
  featureCard: { marginTop: 16 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 15, paddingVertical: 12 },
  divider: { borderTopWidth: 1, borderTopColor: colours.border },
  featureIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#302836', alignItems: 'center', justifyContent: 'center' },
  featureTitle: { ...typography.bodyStrong, color: colours.text },
  featureBody: { ...typography.caption, color: colours.textMuted, marginTop: 1 },
  button: { marginTop: 18 },
  restore: { ...typography.overline, color: colours.violetBright, textAlign: 'center', marginTop: 16 },
  terms: { ...typography.caption, fontSize: 12, lineHeight: 18, color: colours.textMuted, textAlign: 'center', marginTop: 12 },
});
