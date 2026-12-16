import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState, Easing, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { colours, spacing, typography } from '@/theme/tokens';

import { OPENING_DURATION_MS, openingStage, openingTick } from '@/core/map/visibleOpening';
const messages = ['Opening the vault', 'Tracing dream threads', 'Listening for symbols', 'Aligning the constellation'];
const splashSource = require('../assets/branding/rem-oracle-splash-portrait.png');

export default function BootScreen() {
  const onboarded = useSettingsStore((state) => state.hasCompletedOnboarding);
  const reduceMotion = useReducedMotionPreference();
  const battery = useSettingsStore((state) => state.mapQuality === 'battery');
  const duration = OPENING_DURATION_MS;
  const [stage, setStage] = useState(0);
  const [artReady,setArtReady]=useState(false);
  const [artFailed,setArtFailed]=useState(false);
  const latestOnboarded=useRef(onboarded);latestOnboarded.current=onboarded;
  const departed = useRef(false);
  const drift = useRef(new Animated.Value(0)).current;
  const { width, height } = useWindowDimensions();
  const heroHeight = Math.max(160, height - 155);
  const heroWidth = Math.min(width, heroHeight * 0.72);
  const enter = useCallback(() => {
    if (departed.current) return;
    departed.current = true;
    router.replace(latestOnboarded.current ? '/(tabs)/map' : '/onboarding');
  }, []);

  // Some image loaders never deliver onLoadEnd after an interrupted load.
  // Fall back to the brand title, then begin the full nine visible seconds.
  useEffect(()=>{if(artReady)return;const watchdog=setTimeout(()=>{setArtFailed(true);setArtReady(true);},5000);return()=>clearTimeout(watchdog);},[artReady]);

  // Count the actual visible opening, not the database hydration or image fetch.
  // A motion preference change must never reset or shorten the opening clock.
  useEffect(()=>{
    if(!artReady)return;
    let elapsed=0,last=Date.now();
    const visible=()=>AppState.currentState!=='background'&&AppState.currentState!=='inactive'&&(Platform.OS!=='web'||typeof document==='undefined'||document.visibilityState!=='hidden');
    let active=visible();
    const syncVisibility=()=>{active=visible();last=Date.now();};
    const subscription=AppState.addEventListener('change',syncVisibility);
    if(Platform.OS==='web'&&typeof document!=='undefined')document.addEventListener('visibilitychange',syncVisibility);
    const timer=setInterval(()=>{
      const now=Date.now(),delta=now-last;last=now;
      elapsed=openingTick(elapsed,delta,active&&visible());setStage(openingStage(elapsed,messages.length));
      if(elapsed>=duration){clearInterval(timer);enter();}
    },100);
    return()=>{clearInterval(timer);subscription.remove();if(Platform.OS==='web'&&typeof document!=='undefined')document.removeEventListener('visibilitychange',syncVisibility);};
  },[artReady,duration,enter]);
  useEffect(()=>{
    if(!artReady||reduceMotion||battery)return;
    const animation=Animated.timing(drift,{toValue:1,duration,easing:Easing.out(Easing.cubic),useNativeDriver:Platform.OS!=='web'});
    animation.start();return()=>animation.stop();
  },[artReady,battery,drift,duration,reduceMotion]);

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#080a1d', '#040510', '#151226']} style={StyleSheet.absoluteFill} />
      <ScrollView contentContainerStyle={styles.stage} showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { width: heroWidth, height: heroHeight, maxHeight: heroWidth * 1.78 }]}>
          {artFailed?<View style={styles.fallback}><Text style={styles.fallbackTitle}>REM ORACLE</Text><Text style={styles.enterText}>TOHUNGA-TECH</Text></View>:<Animated.Image
            source={splashSource}
            onLoadEnd={()=>setArtReady(true)}
            onError={()=>{setArtFailed(true);setArtReady(true);}}
            accessibilityLabel="REM ORACLE by Tohunga-Tech"
            resizeMode="cover"
            style={[styles.art, !reduceMotion && !battery && {
              transform: [{ scale: drift.interpolate({ inputRange: [0, 1], outputRange: [1.035, 1] }) }],
            }]}
          />}
          <LinearGradient pointerEvents="none" colors={['#04051000', '#04051000', '#0a0a18']} locations={[0, 0.8, 1]} style={StyleSheet.absoluteFill} />
        </View>
        <View style={styles.console}>
          <View style={styles.rail} accessible accessibilityRole="progressbar" accessibilityLabel="Opening the dream vault" accessibilityValue={{ min: 0, max: 4, now: stage + 1 }}>
            {messages.map((message, i) => <View key={message} style={[styles.segment, i <= stage && styles.lit]} />)}
          </View>
          <Text style={styles.message}>{messages[stage]}</Text>
          <View style={styles.actionSlot}><Text style={styles.enterText}>REM ORACLE · TOHUNGA-TECH</Text></View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#040510' },
  stage: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 6 },
  hero: { overflow: 'hidden', backgroundColor: '#040510' },
  art: { width: '100%', height: '100%' },
  fallback:{flex:1,alignItems:'center',justifyContent:'center',gap:12},fallbackTitle:{...typography.h1,color:colours.text},
  console: { alignItems: 'center', padding: spacing.sm, width: '100%', maxWidth: 430 },
  rail: { width: '68%', flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 2, borderRadius: 1, backgroundColor: '#433c58' },
  lit: { backgroundColor: '#9ce7dc' },
  message: { ...typography.caption, color: colours.text, marginTop: 12, textAlign: 'center', letterSpacing: 0.5 },
  actionSlot: { marginTop: 4, minHeight: 46, justifyContent: 'center' },
  enter: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 20 },
  enterText: { ...typography.overline, color: '#d3c3f0', textTransform: 'uppercase' },
  pressed: { opacity: 0.68 },
});
