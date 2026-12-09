import appConfig from '../../app.json';
import { Image, Pressable, StyleSheet, Text, View,useWindowDimensions, Platform } from 'react-native';
import { router } from 'expo-router';
import { WebSafeIcon } from '@/components/ui/WebSafeIcon';
import type { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { GlassCard } from '@/components/ui/GlassCard';
import { MoodSeal } from '@/components/ui/MoodSeal';
import { StatCard } from '@/components/ui/StatCard';
import {VaultProtectionCard} from '@/components/ui/VaultProtectionCard';
import { useDreamStore } from '@/stores/useDreamStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { colours, radius, spacing, typography } from '@/theme/tokens';

export default function ProfileScreen() {
  const dreams = useDreamStore((state) => state.dreams);
  const vaultError = useDreamStore((state) => state.error);
  const vaultLoading=useDreamStore(state=>state.loading);
  const vaultUnverified=Boolean(vaultError)||vaultLoading;
  const displayName = useSettingsStore((state) => state.displayName);
  const tier = useSettingsStore((state) => state.tier);
  const {width,fontScale}=useWindowDimensions();
  const stackStats=width<340||fontScale>1.25;
  const dreamerName = displayName.trim() || 'Dreamer';
  const signature= vaultUnverified?undefined:dreams.slice().sort((a,b)=>Number(b.isPinned)-Number(a.isPinned)||Number(b.isFavourite)-Number(a.isFavourite)||a.id.localeCompare(b.id))[0];
  const lucidCount=dreams.filter(d=>d.isLucid).length;
  const symbolCount = new Set(dreams.flatMap((dream) => dream.analysis.symbols.map((symbol) => symbol.canonical))).size;

  return (
    <Screen>
      <View style={styles.chamber}>
        <Image accessible={false} source={require('../../assets/branding/veil.jpg')} resizeMode="cover" style={styles.chamberArt} />
        <LinearGradient colors={['rgba(10,16,33,0.64)', 'rgba(20,18,42,0.74)', '#0F1021']} style={StyleSheet.absoluteFill} />
        <Image source={require('../../assets/branding/wordmark.png')} resizeMode="contain" style={styles.brandBannerImage} accessibilityLabel="REM ORACLE by Tohunga-Tech" />
        <View style={styles.horizon}>
          <View style={styles.rule} />
          <View style={styles.aura}>
            <LinearGradient colors={['#45415E', '#282440', '#121223']} style={styles.avatar}>
              {signature?<MoodSeal dreamId={signature.id} size={42}/>:<WebSafeIcon name="moon-outline" size={28} color={colours.violetBright}/> }
            </LinearGradient>
            <View style={styles.satellite} />
          </View>
          <View style={styles.rule} />
        </View>
        <Text style={styles.name}>{dreamerName}</Text>
        <Text style={styles.private}>Local vault · {tier === 'pro' ? 'Pro' : 'Free'} access</Text>
      </View>
      <View style={[styles.stats,stackStats&&{flexDirection:'column'}]}>
        <StatCard value={vaultUnverified?'—':dreams.length} label="Dreams" onPress={()=>router.push({pathname:'/(tabs)/journal',params:{filter:'all'}})} accessibilityLabel={vaultUnverified?'Open journal; dream count unavailable':'Open all '+dreams.length+' dreams'}/>
        <StatCard value={vaultUnverified?'—':`${dreams.length?Math.round(lucidCount/dreams.length*100):0}%`} label="Lucid" onPress={()=>router.push({pathname:'/(tabs)/journal',params:{filter:'lucid'}})} accessibilityLabel={vaultUnverified?'Open lucid dreams; count unavailable':'Open '+lucidCount+' lucid dreams'}/>
        <StatCard value={vaultUnverified?'—':symbolCount} label="Unique symbols" onPress={()=>router.push({pathname:'/(tabs)/insights',params:{section:'symbols'}})} accessibilityLabel={'Explore symbols in your permitted Insights window'}/>
      </View>

      <Text style={styles.statNote}>{vaultUnverified?'Vault counts are unavailable until the read succeeds.':'Whole local vault · symbol exploration follows your Insights access.'}</Text>
      <GlassCard style={{marginTop:12}}>
        <View style={styles.vaultHeading}>
          <WebSafeIcon name="shield-checkmark-outline" size={24} color={vaultError?colours.amber:colours.violetBright}/>
          <View style={{flex:1}}>
            <Text style={styles.menuLabel}>Vault health</Text>
            <Text style={styles.menuDetail}>{vaultError?'Read could not be verified':vaultLoading?'Checking journal…':dreams.length?'Records available in this session':'No records currently visible'}</Text>
          </View>
        </View>
        <View style={{paddingHorizontal:12,paddingBottom:12}}><VaultProtectionCard/></View>
        <Text style={styles.vaultNote}>{vaultError?'Keep your existing storage intact and retry from the Journal.': 'Local records are not a separate backup. Keep a copy outside this device or browser.'}</Text>
        <MenuRow icon="albums-outline" label="Inspect dream journal" onPress={()=>router.push({pathname:'/(tabs)/journal',params:{filter:'all'}})}/>
        {Platform.OS==='web'?<MenuRow icon="search-outline" label="Read-only storage diagnostics" detail="Leaves this screen; close other REM ORACLE windows first" onPress={()=>{window.location.assign('/vault-guardian.html');}}/>:null}
        {Platform.OS==='web'?<MenuRow icon="search-outline" label="Count stored dream records" detail="Read-only record inspector · close other REM ORACLE windows first" onPress={()=>{window.location.assign('/vault-record-inspection.html');}}/>:null}
        <MenuRow icon="save-outline" label="Backup options" onPress={()=>router.push('/settings')} last/>
      </GlassCard>
      {tier === 'free' ? (
        <Pressable accessibilityRole="button" onPress={() => router.push('/paywall')} style={styles.proPress}>
          <LinearGradient colors={['#392B39', '#221B2D', '#171522']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.proCard}>
            <WebSafeIcon name="sparkles" size={22} color={colours.amber} />
            <View style={{ flex: 1 }}><Text style={styles.proTitle}>Explore REM ORACLE Pro</Text><Text style={styles.proBody}>Follow recurring symbols further back through your vault.</Text></View>
            <WebSafeIcon name="arrow-forward" size={20} color={colours.amber} />
          </LinearGradient>
        </Pressable>
      ) : null}

      <Text style={styles.section}>YOUR ORACLE</Text>
      <GlassCard style={{marginBottom:12}}>
        <MenuRow icon="planet-outline" label="Explore your dream universe" detail={vaultUnverified?'Vault read unavailable':`${dreams.filter(d=>d.isFavourite || d.isPinned).length} saved for revisiting`} onPress={() => router.push('/(tabs)/map')} />
        <MenuRow icon="albums-outline" label="Return to the journal" detail="Search, pin and rediscover" onPress={() => router.push('/(tabs)/journal')} />
        <MenuRow icon="git-network-outline" label="Explore dream patterns" detail="Archaeology & organic discoveries" onPress={()=>router.push('/(tabs)/insights')} last />
      </GlassCard>
      <GlassCard>
        <MenuRow icon="settings-outline" label="Settings & appearance" onPress={() => router.push('/settings')} />
        <MenuRow icon="shield-checkmark-outline" label="Privacy architecture" detail="Local-first dream analysis · no account required" />
        <MenuRow icon="save-outline" label="Vault & backups" detail="Free JSON export & restore · voice notes excluded" onPress={()=>router.push('/settings')} />
        <MenuRow icon="cloud-offline-outline" label="Local Oracle engine" detail="Analysis runs on this device; web loading may require a connection" last />
      </GlassCard>

      <Text style={styles.section}>REM ORACLE</Text>
      <GlassCard>
        <MenuRow icon="information-circle-outline" label="Version" detail={appConfig.expo.version} />
        <MenuRow icon="business-outline" label="Built by" detail="Tohunga-Tech" last />
      </GlassCard>
    </Screen>
  );
}

function MenuRow({ icon, label, detail, onPress, last }: { icon: keyof typeof Ionicons.glyphMap; label: string; detail?: string; onPress?: () => void; last?: boolean }) {
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress} style={[styles.menuRow, !last && styles.menuDivider]}>
      <View style={styles.menuIcon}><WebSafeIcon name={icon} size={22} color={colours.violetBright} /></View>
      <View style={{ flex: 1 }}><Text style={styles.menuLabel}>{label}</Text>{detail ? <Text style={styles.menuDetail}>{detail}</Text> : null}</View>
      {onPress ? <WebSafeIcon name="chevron-forward" size={20} color={colours.textFaint} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  vaultHeading:{flexDirection:'row',alignItems:'center',gap:12,padding:16},
  vaultNote:{...typography.caption,color:colours.textMuted,paddingHorizontal:16,paddingBottom:10},
  chamber: { alignItems: 'center', overflow: 'hidden', borderRadius: radius.lg, borderWidth: 1, borderColor: colours.border, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 14, marginTop: 12 },
  chamberArt: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  brandBannerImage: { width: '100%', maxWidth: 318, height: 76 },
  horizon: { width: '100%', maxWidth: 360, flexDirection: 'row', alignItems: 'center', marginVertical: 8 },
  rule: { flex: 1, height: 1, backgroundColor: '#494257' },
  aura: { width: 64, height: 64, borderRadius: 32, borderWidth: 1, borderColor: '#797086', alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 50, height: 50, borderRadius: 25, borderWidth: 1, borderColor: '#8A83A6', alignItems: 'center', justifyContent: 'center' },
  satellite: { position: 'absolute', top: 4, right: 9, width: 5, height: 5, borderRadius: 3, backgroundColor: colours.cyan },
  avatarText: { fontSize: 25, color: colours.text, fontWeight: '500' },
  name: { ...typography.h1, color: colours.text, textAlign: 'center' },
  private: { ...typography.caption, color: colours.textMuted, marginTop: 4, textAlign: 'center' },
  stats: { flexDirection: 'row', gap: 6, marginTop: 10 },
  statNote:{...typography.caption,color:colours.textMuted,marginTop:6,textAlign:'center'},
  proPress: { marginTop: 18 },
  proCard: { borderWidth: 1, borderColor: '#69543D', borderRadius: radius.lg, padding: 20, flexDirection: 'row', alignItems: 'center', gap: 12 },
  proTitle: { ...typography.h3, color: colours.white },
  proBody: { ...typography.caption, color: 'rgba(255,255,255,0.78)', marginTop: 3 },
  section: { ...typography.overline, color: colours.textMuted, marginTop: spacing.xl, marginBottom: spacing.sm },
  menuRow: { minHeight: 72, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 14 },
  menuDivider: { borderBottomWidth: 1, borderBottomColor: colours.border },
  menuIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: 'rgba(157,92,255,0.11)', alignItems: 'center', justifyContent: 'center' },
  menuLabel: { ...typography.bodyStrong, color: colours.text,flexShrink:1 },
  menuDetail: { ...typography.caption, color: colours.textMuted, marginTop: 2 },
});
