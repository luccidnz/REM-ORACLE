import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Image, Pressable, ScrollView, StyleSheet, Text, View,useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router,useFocusEffect,useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { WebSafeIcon } from '@/components/ui/WebSafeIcon';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { CinematicDreamMap, type DreamMapRendererStatus } from '@/components/map/CinematicDreamMap';
import { LinearGradient } from 'expo-linear-gradient';
import { DreamPortal } from '@/components/map/DreamPortal';
import { UniverseStudio } from '@/components/map/UniverseStudio';
import { ambienceGain,type Soundscape } from '@/core/map/universePreferences';
import { useUniversePreferences } from '@/components/map/useUniversePreferences';
import { appendTrail, previousTrailDream, unseenNeighbour, rememberVisit, unvisitedPool } from '@/core/map/explorationTrail';
import { selectMapDreams,type CameraCommand } from '@/core/map/mapExploration';
import { directResonance,livingConstellations } from '@/core/map/livingUniverse';
import { DreamAtlasPicker } from '@/components/map/DreamAtlasPicker';
import { rediscoverDream } from '@/core/map/atlasDiscovery';
import { MoodSeal } from '@/components/ui/MoodSeal';
import { formatDreamDate } from '@/utils/date';
import { filterDreamsByWindow, projectDreamsForView, type MapViewMode } from '@/core/map/views';
import { useDreamStore } from '@/stores/useDreamStore';
import { useEntitlements, useSettingsStore } from '@/stores/useSettingsStore';
import { colours, radius, shadows, typography } from '@/theme/tokens';
import { MOOD_PALETTE } from '@/core/analysis/lexicons';
import { mapRenderProfile } from '@/core/map/renderPolicy';
import { TESTER_TOOLS_ENABLED } from '@/config/runtimeProfile';
import { MAP_THEMES } from '@/components/map/theme';
import { OracleAlert } from '@/services/ui/OracleAlert';

const AUDIO_SOURCES:Record<Soundscape,number>={
 'tidal-veil':require('../../assets/audio/tidal-veil.wav'),
 'mist-forest':require('../../assets/audio/mist-forest.wav'),
 'astral-current':require('../../assets/audio/astral-current.wav'),
};
const MODES: Array<{ key: MapViewMode; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: 'universe', label: 'Universe', icon: 'planet-outline' },
  { key: 'constellations', label: 'Constellations', icon: 'git-network-outline' },
  { key: 'timeline', label: 'Timeline', icon: 'time-outline' },
];
const WINDOWS = [
  { label: 'All', value: null },
  { label: '30D', value: 30 },
  { label: '90D', value: 90 },
  { label: '1Y', value: 365 },
] as const;

export default function DreamMapScreen() {
  const dreams = useDreamStore((state) => state.dreams);
  const connections = useDreamStore((state) => state.connections);
  const selectedDreamId = useDreamStore((state) => state.selectedDreamId);
  const setSelectedDream = useDreamStore((state) => state.setSelectedDream);
  const hydrate = useDreamStore((state) => state.hydrate);
  const reduceMotion = useReducedMotionPreference();
  const mapQuality = useSettingsStore((state) => state.mapQuality);
  const mapTheme = useSettingsStore((state) => state.mapTheme);
  const soundEnabled = useSettingsStore((state) => state.soundEnabled);
  const hapticsEnabled = useSettingsStore((state) => state.hapticsEnabled);
  const updateSetting = useSettingsStore((state) => state.update);
  const entitlements = useEntitlements();
  const [mode, setMode] = useState<MapViewMode>('universe');
  const {focus,studio}=useLocalSearchParams<{focus?:string;studio?:string}>();
  const [windowDays, setWindowDays] = useState<number | null>(null);
  useEffect(()=>{if(typeof focus==='string'){setMode('universe');setWindowDays(null);setSelectedDream(focus);router.setParams({focus:undefined});}},[focus,setSelectedDream]);
  const [rendererStatus, setRendererStatus] = useState<DreamMapRendererStatus>('waiting');
  const [rendererDetail, setRendererDetail] = useState<string | null>(null);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [atlasOpen, setAtlasOpen] = useState(false);
  const [atlasConnected,setAtlasConnected]=useState(false);
  const [controlsExpanded,setControlsExpanded]=useState(false);
  const [quiet,setQuiet]=useState(false);
  const [trail,setTrail]=useState<string[]>([]);
  const [visited,setVisited]=useState<string[]>([]);
  const [cameraCommand,setCameraCommand]=useState<CameraCommand|null>(null);
  const command=(kind:CameraCommand['kind'])=>setCameraCommand(previous=>({kind,sequence:(previous?.sequence??0)+1}));
  const {height}=useWindowDimensions();
  const compact=height<660;
  const [studioOpen,setStudioOpen]=useState(false);
  useEffect(()=>{if(studio==='open'){setStudioOpen(true);router.setParams({studio:undefined});}},[studio]);
  const [focusedConstellation,setFocusedConstellation]=useState<string|null>(null);
  const [portalId,setPortalId]=useState<string|null>(null);
  const universe=useUniversePreferences();
  const [sceneActive, setSceneActive] = useState(true);
  useFocusEffect(useCallback(() => {
    setSceneActive(AppState.currentState !== 'background' && AppState.currentState !== 'inactive');
    const subscription = AppState.addEventListener('change', (state) => setSceneActive(state === 'active'));
    return () => { subscription.remove(); setSceneActive(false); };
  }, []));
  const player = useAudioPlayer(AUDIO_SOURCES[universe.value.soundscape]);
  const soundBusyRef=useRef(false);
  const [soundBusy,setSoundBusy]=useState(false);
  const fadeTimer=useRef<ReturnType<typeof setInterval>|null>(null);
  const desiredGain=useRef(ambienceGain(universe.value.volume));desiredGain.current=ambienceGain(universe.value.volume);
  const stopFade=useCallback(()=>{if(fadeTimer.current!==null){clearInterval(fadeTimer.current);fadeTimer.current=null;}},[]);
  const startAmbience=useCallback(()=>{
    stopFade();player.loop=true;player.volume=0;player.play();
    let step=0;fadeTimer.current=setInterval(()=>{try{step++;player.volume=desiredGain.current*Math.min(1,step/12);if(step>=12)stopFade();}catch{stopFade();}},55);
  },[player,stopFade]);
  const pauseAmbience=useCallback(()=>{stopFade();try{player.pause();}catch{/* player disposed */}},[player,stopFade]);

  const nodeLimit = entitlements.limits['map.nodes'];
  const constellationLimit = entitlements.limits['map.constellationFocus'];
  const timelineUnlocked = entitlements.limits['map.timeline'] === true;
  const premiumThemesUnlocked = entitlements.limits['themes.premium'] === true;

  const eligibleDreams=useMemo(()=>{
    const inWindow=mode==='timeline'?filterDreamsByWindow(dreams,windowDays):dreams;
    return selectMapDreams(inWindow,selectedDreamId,nodeLimit,mode==='constellations'?constellationLimit:undefined);
  },[constellationLimit,dreams,mode,nodeLimit,selectedDreamId,windowDays]);

  const constellation = useMemo(()=>mode==='constellations'?livingConstellations(eligibleDreams,typeof constellationLimit==='number'&&Number.isFinite(constellationLimit)?constellationLimit:8):null,[eligibleDreams,mode,constellationLimit]);
  const visibleDreams=useMemo(()=>constellation?.dreams??projectDreamsForView(eligibleDreams,mode),[constellation,eligibleDreams,mode]);
  const renderProfile = useMemo(() => mapRenderProfile(mapQuality, visibleDreams.length), [mapQuality, visibleDreams.length]);

  const visibleIds = useMemo(() => new Set(visibleDreams.map((dream) => dream.id)), [visibleDreams]);
  const visibleConnections = useMemo(
    () => connections.filter((connection) => visibleIds.has(connection.fromDreamId) && visibleIds.has(connection.toDreamId)),
    [connections, visibleIds],
  );
  const modeCaption = useMemo(() => {
    if (mode === 'timeline' && visibleDreams.length) {
      const first = visibleDreams[0]!.dreamDate;
      const last = visibleDreams[visibleDreams.length - 1]!.dreamDate;
      return first === last ? first : `${first}  →  ${last}`;
    }
    if (mode === 'constellations' && visibleDreams.length) {
      const count=constellation?.groups.length??0;
      return `${count} recurring ${count===1?'constellation':'constellations'} · ${visibleConnections.length} ${visibleConnections.length===1?'thread':'threads'}`;
    }
    return `${visibleDreams.length} ${visibleDreams.length === 1 ? 'orb' : 'orbs'} · ${visibleConnections.length} ${visibleConnections.length === 1 ? 'thread' : 'threads'}`;
  }, [mode, visibleDreams, visibleConnections.length,constellation]);

  const selectedDream = useMemo(() => visibleDreams.find((dream) => dream.id === selectedDreamId) ?? null, [selectedDreamId, visibleDreams]);
  useEffect(()=>{if(portalId&&(!sceneActive||selectedDream?.id!==portalId))setPortalId(null);},[portalId,sceneActive,selectedDream?.id]);
  const selectedNeighbours=useMemo(()=>{const scores=directResonance(visibleConnections,selectedDreamId);return visibleDreams.filter(d=>scores.has(d.id)).sort((a,b)=>(scores.get(b.id)??0)-(scores.get(a.id)??0)||a.id.localeCompare(b.id));},[visibleConnections,selectedDreamId,visibleDreams]);
  const dreamLookup=useMemo(()=>new Map(dreams.map(d=>[d.id,d])),[dreams]);
  const previousDream=previousTrailDream(trail,selectedDreamId,visibleIds);
  const nextEcho=unseenNeighbour(selectedNeighbours,visited,selectedDreamId);
  useEffect(()=>{if(selectedDreamId&&visibleIds.has(selectedDreamId)){setTrail(old=>appendTrail(old,selectedDreamId));setVisited(old=>rememberVisit(old,selectedDreamId));}},[selectedDreamId,visibleIds]);
  useEffect(()=>{setTrail(old=>old.filter(id=>dreamLookup.has(id)));setVisited(old=>old.filter(id=>dreamLookup.has(id)));},[dreamLookup]);
  const selectedConnectionCount = useMemo(() => selectedDream
    ? visibleConnections.filter((connection) => connection.fromDreamId === selectedDream.id || connection.toDreamId === selectedDream.id).length
    : 0, [selectedDream, visibleConnections]);

  useFocusEffect(useCallback(() => { void hydrate(); return()=>setPortalId(null); }, [hydrate]));

  const updateRendererStatus = useCallback((status: DreamMapRendererStatus, detail?: string) => {
    setRendererStatus(status);
    setRendererDetail(detail ?? null);
  }, []);

  useEffect(() => {
    if (!timelineUnlocked && mode === 'timeline') {
      setMode('universe');
      setWindowDays(null);
      setSelectedDream(null);
    }
  }, [mode, setSelectedDream, timelineUnlocked]);

  useEffect(() => {
    if (!premiumThemesUnlocked && MAP_THEMES[mapTheme].premium) {
      void updateSetting('mapTheme', 'oracle').catch((error: unknown) => {
        OracleAlert.alert('Map theme unavailable', error instanceof Error ? error.message : 'Could not restore the free Dream Map atmosphere.');
      });
    }
  }, [mapTheme, premiumThemesUnlocked, updateSetting]);

  useEffect(() => {
    player.loop = true;
    if(fadeTimer.current===null)player.volume = ambienceGain(universe.value.volume);
    void setAudioModeAsync({ playsInSilentMode: true }).catch(()=>undefined);
  }, [player,universe.value.volume]);

  useFocusEffect(useCallback(() => {
    try {if (universe.ready && soundEnabled && sceneActive && !portalId) startAmbience();}catch{/* autoplay can be restricted by the browser */}
    return pauseAmbience;
  }, [startAmbience,pauseAmbience,soundEnabled,sceneActive,portalId,universe.ready,universe.value.soundscape]));

  const selectDream = (dream: (typeof dreams)[number]) => {
    setQuiet(false);
    setFocusedConstellation(null);
    setSelectedDream(dream.id);
    if (hapticsEnabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(()=>undefined);
  };

  const selectMode = (next: MapViewMode) => {
    if (next === 'timeline' && !timelineUnlocked) {
      router.push('/paywall');
      return;
    }
    setSelectedDream(null);
    setFocusedConstellation(null);
    setTrail([]);
    setMode(next);
    if (hapticsEnabled) void Haptics.selectionAsync().catch(()=>undefined);
  };

  const toggleSound = async () => {
    if(soundBusyRef.current||!universe.ready)return;
    soundBusyRef.current=true;setSoundBusy(true);
    const next = !soundEnabled;
    try {
      if(next&&sceneActive&&!portalId)startAmbience();else pauseAmbience();
      await updateSetting('soundEnabled', next);
      if (hapticsEnabled) void Haptics.selectionAsync().catch(()=>undefined);
    } catch(error) {try{if(soundEnabled&&sceneActive&&!portalId)startAmbience();else pauseAmbience();}catch{}OracleAlert.alert('Sound setting unavailable',error instanceof Error?error.message:'Unable to save sound preference.');}
    finally{soundBusyRef.current=false;setSoundBusy(false);}
  };

  return (
    <View style={styles.root}>
      <CinematicDreamMap
        active={sceneActive && !atlasOpen && !studioOpen && !portalId}
        cameraCommand={cameraCommand}
        material={universe.value.material}
        waves={universe.value.waves}
        drift={universe.value.drift}
        constellationGroups={constellation?.groups}
        focusedConstellation={selectedDreamId?null:focusedConstellation}
        dreams={visibleDreams}
        connections={visibleConnections}
        selectedDreamId={selectedDreamId}
        reduceMotion={reduceMotion}
        quality={mapQuality}
        themeKey={mapTheme}
        onSelectDream={selectDream}
        onClearSelection={() => {setFocusedConstellation(null);setSelectedDream(null);}}
        onRendererStatus={updateRendererStatus}
      />
      {!quiet?<View pointerEvents="none" style={styles.headerShade}>
        <LinearGradient colors={['#070815', 'rgba(7,8,21,.80)', 'rgba(7,8,21,0)']} style={StyleSheet.absoluteFill} />
      </View>:null}
      <SafeAreaView style={StyleSheet.absoluteFill} pointerEvents="box-none" edges={['top']}>
        {quiet?<View style={[styles.quietHeader,{flexDirection:'row',gap:8}]} pointerEvents="box-none"><Pressable accessibilityRole="button" onPress={()=>setQuiet(false)} style={styles.atlasButton}><WebSafeIcon name="eye-outline" size={17} color={colours.cyan}/><Text style={styles.atlasText}>Show map controls</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel={soundEnabled?'Mute dream ambience':'Play dream ambience'} disabled={soundBusy||!universe.ready} onPress={()=>void toggleSound()} style={styles.sound}><WebSafeIcon name={soundEnabled?'volume-medium':'volume-mute-outline'} size={21} color={colours.cyan}/></Pressable></View>:<>
        <View style={styles.header} pointerEvents="box-none">
          <View style={styles.headerCopy}>
            <Text style={styles.title}>Dream Map</Text>
            <Text style={styles.subtitle}>{modeCaption}</Text>
          </View>
          <View style={styles.headerActions}>
            {TESTER_TOOLS_ENABLED ? (
              <Pressable style={styles.sound} onPress={() => setDiagnosticsOpen((value) => !value)} accessibilityLabel="Map diagnostics">
                <WebSafeIcon name="bug-outline" size={20} color={diagnosticsOpen ? colours.amber : colours.textMuted} />
              </Pressable>
            ) : null}
            <Pressable accessibilityRole="button" disabled={soundBusy||!universe.ready} style={styles.sound} onPress={() => { void toggleSound(); }} accessibilityLabel={soundEnabled ? 'Mute dream ambience' : 'Play dream ambience'}>
              <WebSafeIcon name={soundEnabled ? 'volume-medium' : 'volume-mute-outline'} size={21} color={soundEnabled ? colours.cyan : colours.textMuted} />
            </Pressable>
            <Pressable style={styles.add} onPress={() => router.push('/dream/new')} accessibilityLabel="Record a dream">
              <WebSafeIcon name="add" size={34} color={colours.white} />
            </Pressable>
          </View>
        </View>

        {TESTER_TOOLS_ENABLED && diagnosticsOpen ? (
          <View style={styles.diagnostics} pointerEvents="auto">
            <Text style={styles.diagnosticsTitle}>Map diagnostics</Text>
            <Text style={styles.diagnosticsText}>Renderer: {rendererStatus}</Text>
            <Text style={styles.diagnosticsText}>Vault nodes: {dreams.length}</Text>
            <Text style={styles.diagnosticsText}>Rendered nodes: {visibleDreams.length}</Text>
            <Text style={styles.diagnosticsText}>Vault edges: {connections.length}</Text>
            <Text style={styles.diagnosticsText}>Rendered edges: {visibleConnections.length}</Text>
            <Text style={styles.diagnosticsText}>Mode: {mode}</Text>
            <Text style={styles.diagnosticsText}>Quality: {mapQuality} → Effective quality: {renderProfile.effectiveQuality}</Text>
            <Text style={styles.diagnosticsText}>Theme: {mapTheme} · Tier: {entitlements.tier}</Text>
            {rendererDetail ? <Text numberOfLines={2} style={styles.diagnosticsError}>{rendererDetail}</Text> : null}
          </View>
        ) : null}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modeRow} style={styles.modeScroller} pointerEvents="box-none">
          {MODES.map((entry) => {
            const locked = entry.key === 'timeline' && !timelineUnlocked;
            const active = mode === entry.key;
            return (
              <Pressable key={entry.key} accessibilityRole="button" accessibilityLabel={locked ? 'Timeline, Pro feature' : entry.label} accessibilityState={{ selected: active }} onPress={() => selectMode(entry.key)} style={[styles.mode, active && styles.modeActive]}>
                <WebSafeIcon name={locked ? 'lock-closed-outline' : entry.icon} size={15} color={active ? colours.violetBright : colours.textMuted} />
                <Text style={[styles.modeText, active && styles.modeTextActive]}>{entry.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {visibleDreams.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.modeScroller} contentContainerStyle={[styles.modeRow,{paddingVertical:7}]} pointerEvents="box-none">
            <Pressable accessibilityRole="button" onPress={() => {setAtlasConnected(false);setAtlasOpen(true);}} style={styles.atlasButton}>
              <WebSafeIcon name="search-outline" size={17} color={colours.cyan} /><Text style={styles.atlasText}>Dream Atlas</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => {
              const dream = rediscoverDream(unvisitedPool(visibleDreams,visited), selectedDreamId);
              if (dream) selectDream(dream);
            }} style={styles.atlasButton}>
              <WebSafeIcon name="sparkles" size={16} color={colours.amber} /><Text style={styles.atlasText}>Rediscover</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={()=>setQuiet(true)} style={styles.atlasButton}><WebSafeIcon name="eye-outline" size={17} color={colours.violetBright}/><Text style={styles.atlasText}>Quiet view</Text></Pressable>
          </ScrollView>
        ) : null}

        {compact?<Pressable accessibilityRole="button" accessibilityState={{expanded:controlsExpanded}} onPress={()=>setControlsExpanded(v=>!v)} style={[styles.atlasButton,{alignSelf:'flex-start',marginHorizontal:18,marginBottom:5}]}><Text style={styles.atlasText}>{controlsExpanded?'Hide universe controls':'Universe controls'} {controlsExpanded?'−':'+'}</Text></Pressable>:null}
        {(!compact||controlsExpanded||mode==='constellations')?<ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.modeScroller} contentContainerStyle={styles.modeRow}>
          <Pressable accessibilityRole="button" onPress={()=>setStudioOpen(true)} style={styles.atlasButton}><WebSafeIcon name="settings-outline" size={16} color={colours.violetBright}/><Text style={styles.atlasText}>Universe Studio</Text></Pressable>
          {constellation?.groups.map(g=><Pressable key={g.key} accessibilityRole="button" accessibilityLabel={'Explore '+g.label+' constellation'} accessibilityState={{selected:focusedConstellation===g.key&&!selectedDreamId}} onPress={()=>{setSelectedDream(null);setFocusedConstellation(previous=>previous===g.key?null:g.key);}} style={[styles.atlasButton,focusedConstellation===g.key&&!selectedDreamId&&styles.modeActive]}><Text style={styles.atlasText}>{g.label} · {g.form} · {g.ids.length}</Text></Pressable>)}
        </ScrollView>:null}
        {mode === 'timeline' ? (
          <View style={styles.windowRow}>
            {WINDOWS.map((entry) => (
              <Pressable key={entry.label} accessibilityRole="button" accessibilityState={{ selected: windowDays === entry.value }} onPress={() => setWindowDays(entry.value)} style={[styles.window, windowDays === entry.value && styles.windowActive]}>
                <Text style={[styles.windowText, windowDays === entry.value && styles.windowTextActive]}>{entry.label}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        </>}
        {visibleDreams.length>0&&rendererStatus!=='error'?<View pointerEvents="box-none" style={[styles.cameraRail,{top:quiet?70:compact?238:260}]}>{(['in','out','reset',...(quiet?['left','right'] as const:[])] as const).map(kind=><Pressable key={kind} accessibilityRole="button" accessibilityLabel={kind==='in'?'Zoom in':kind==='out'?'Zoom out':kind==='left'?'Orbit left':kind==='right'?'Orbit right':'Recentre map'} onPress={()=>{if(kind==='reset'){setSelectedDream(null);setFocusedConstellation(null);}command(kind);}} style={styles.cameraButton}><Text style={styles.cameraGlyph}>{kind==='in'?'+':kind==='out'?'−':kind==='left'?'‹':kind==='right'?'›':'◎'}</Text></Pressable>)}</View>:null}
        {!quiet&&visibleDreams.length === 0 && rendererStatus !== 'error' ? (
          <ScrollView style={styles.emptyScroll} contentContainerStyle={styles.emptyWrap} showsVerticalScrollIndicator={false}>
            <View style={styles.emptyCard}>
              <Image accessible={false} source={require('../../assets/branding/veil.jpg')} resizeMode="cover" style={styles.emptyArt} />
              <LinearGradient colors={['rgba(8,9,24,.2)', 'rgba(9,10,26,.8)', '#0C0D20']} locations={[0, .43, 1]} style={StyleSheet.absoluteFill} />
              <View style={styles.emptyContent}>
                <View style={styles.sealRing}><Image accessible={false} source={require('../../assets/branding/seal.png')} style={styles.seal} /></View>
                <Text style={styles.emptyTitle}>{dreams.length ? 'A quiet stretch of time' : 'Light your first orb'}</Text>
                <Text style={styles.emptyBody}>{dreams.length
                  ? 'Your dreams fall outside this window. Open the full timeline to find them.'
                  : 'A face, a colour, a place you almost remember. Save one fragment and it takes its place among the stars.'}</Text>
                <Pressable accessibilityRole="button" style={styles.emptyAction} onPress={() => dreams.length ? setWindowDays(null) : router.push('/dream/new')}>
                  <Text style={styles.emptyActionText}>{dreams.length ? 'Show all dreams' : 'Record first dream'}</Text>
                  <WebSafeIcon name="arrow-forward" size={16} color="#EFEBFF" />
                </Pressable>
              </View>
            </View>
            <Text style={styles.emptyHint}>Drag to orbit · pinch to travel · tap an orb to focus</Text>
          </ScrollView>
        ) : null}

        {!quiet&&mode === 'constellations' && !selectedDream && typeof constellationLimit === 'number' && Number.isFinite(constellationLimit) && dreams.length > visibleDreams.length ? (
          <Pressable style={styles.limitNotice} onPress={() => router.push('/paywall')}>
            <WebSafeIcon name="sparkles" size={15} color={colours.amber} />
            <Text style={styles.limitNoticeText}>Free view reveals {constellationLimit} constellations · open all with Pro</Text>
          </Pressable>
        ) : null}

        {!quiet&&selectedDream ? (
          <View style={[styles.focusCard,{bottom:compact?78:100,minHeight:compact?108:132}]}>
            <MoodSeal dreamId={selectedDream.id} size={48} />
            <View style={styles.focusMain}>
            <Pressable accessibilityRole="button" accessibilityLabel={'Enter '+selectedDream.title} onPress={() => setPortalId(selectedDream.id)}>
              <View style={styles.focusMetaRow}>
                <Text style={[styles.focusMood, { color: MOOD_PALETTE[selectedDream.analysis.dominantMood].glow }]}>{MOOD_PALETTE[selectedDream.analysis.dominantMood].label.toUpperCase()}</Text>
                <Text style={styles.focusMeta}>{selectedConnectionCount} {selectedConnectionCount === 1 ? 'connection' : 'connections'}{selectedDream.isLucid ? ' · LUCID' : ''}</Text>
              </View>
              <Text numberOfLines={1} style={styles.focusTitle}>{selectedDream.title}</Text>
              <Text numberOfLines={2} style={styles.focusSummary}>{mode === 'timeline'
                ? formatDreamDate(selectedDream.dreamDate)
                : mode === 'constellations' && selectedDream.analysis.symbols.length
                  ? selectedDream.analysis.symbols.slice(0, 3).map((symbol) => symbol.label).join(' · ')
                  : selectedDream.analysis.summary}</Text>
            </Pressable>
            {selectedNeighbours.length?<View style={{flexDirection:'row',flexWrap:'wrap',gap:6,marginTop:5}}><Pressable accessibilityRole="button" onPress={()=>{if(nextEcho)selectDream(nextEcho);}} style={styles.linkChip}><Text numberOfLines={1} style={styles.linkText}>Follow echo →</Text></Pressable><Pressable accessibilityRole="button" onPress={()=>{setAtlasConnected(true);setAtlasOpen(true);}} style={styles.linkChip}><Text style={styles.linkText}>Echoes ({selectedNeighbours.length})</Text></Pressable></View>:null}
            {previousDream?<Pressable accessibilityRole="button" accessibilityLabel="Return to previous dream" onPress={()=>{setTrail(old=>{const index=old.lastIndexOf(previousDream);return index<0?[previousDream]:old.slice(0,index+1);});setSelectedDream(previousDream);}} style={[styles.linkChip,{alignSelf:'flex-start',marginTop:5}]}><Text numberOfLines={1} style={styles.linkText}>‹ {dreamLookup.get(previousDream)?.title??'Previous dream'}</Text></Pressable>:null}
            </View>
            <View style={styles.focusActions}>
              <Pressable style={styles.focusClose} onPress={() => setSelectedDream(null)} accessibilityLabel="Close dream focus"><WebSafeIcon name="close" size={18} color={colours.textMuted} /></Pressable>
              <Pressable style={styles.focusEnter} onPress={() => setPortalId(selectedDream.id)} accessibilityLabel="Enter dream portal"><WebSafeIcon name="arrow-forward" size={20} color={colours.white} /></Pressable>
            </View>
          </View>
        ) : !quiet&&visibleDreams.length > 0 && rendererStatus !== 'error' ? (
          <View style={styles.hint} pointerEvents="none">
            <WebSafeIcon name="finger-print-outline" size={16} color={colours.textMuted} />
            <Text style={styles.hintText}>{focusedConstellation&&!selectedDreamId?'Tap a dream in this formation, or its label to return.':'Drag to orbit · pinch to travel · tap an orb to focus'}</Text>
          </View>
        ) : null}
      </SafeAreaView>
      {studioOpen?<UniverseStudio soundEnabled={soundEnabled} soundBusy={soundBusy} onToggleSound={()=>void toggleSound()} previewDreamId={selectedDream?.id??visibleDreams[0]?.id??null} value={universe.value} ready={universe.ready} error={universe.error} theme={mapTheme} allowPremium={premiumThemesUnlocked} onTheme={key=>{void updateSetting('mapTheme',key).catch((error:unknown)=>OracleAlert.alert('Atmosphere not saved',error instanceof Error?error.message:'Unable to save theme.'));}} onUpdate={universe.update} onClose={()=>setStudioOpen(false)}/>:null}
      {portalId&&sceneActive&&selectedDream?.id===portalId?<DreamPortal id={portalId} title={selectedDream.title} reduceMotion={reduceMotion} onCancel={()=>setPortalId(null)} onEnter={()=>{setPortalId(null);router.push(`/dream/${portalId}`);}}/>:null}
      {atlasOpen ? <DreamAtlasPicker visitedIds={visited} initialLens={atlasConnected?'linked':'all'} dreams={visibleDreams} connections={visibleConnections} selectedId={selectedDream?.id ?? null} onClose={() => setAtlasOpen(false)} onSelect={dream => { selectDream(dream); setAtlasOpen(false); }} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colours.void },
  quietHeader:{alignSelf:'flex-start',margin:18},cameraRail:{position:'absolute',right:12,gap:6},cameraButton:{width:44,height:44,borderRadius:22,borderWidth:1,borderColor:colours.borderStrong,backgroundColor:'#0B1025D9',alignItems:'center',justifyContent:'center'},cameraGlyph:{color:colours.text,fontSize:23,lineHeight:28},
  headerShade: { position: 'absolute', top: 0, left: 0, right: 0, height: 210 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12 },
  headerCopy: { flex: 1, minWidth: 0, paddingRight: 8, paddingTop: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { ...typography.h1, fontSize: 30, lineHeight: 34, color: colours.text, textShadowColor: '#000', textShadowRadius: 18 },
  subtitle: { ...typography.caption, color: colours.textMuted, marginTop: 3, lineHeight: 18 },
  sound: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(8,8,22,0.78)', borderWidth: 1, borderColor: colours.border },
  add: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#513082', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', ...shadows.glow },
  diagnostics: { position: 'absolute', top: 154, right: 18, zIndex: 20, width: 250, padding: 12, borderRadius: radius.md, backgroundColor: 'rgba(4,4,14,0.94)', borderWidth: 1, borderColor: colours.borderStrong },
  diagnosticsTitle: { ...typography.bodyStrong, color: colours.cyan, marginBottom: 5 },
  diagnosticsText: { ...typography.caption, color: colours.textMuted, lineHeight: 17 },
  diagnosticsError: { ...typography.caption, color: colours.amber, marginTop: 5, lineHeight: 16 },
  atlasRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, paddingHorizontal: 18, marginVertical: 7 },
  atlasButton: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: 'rgba(8,9,24,.86)', borderWidth: 1, borderColor: colours.borderStrong },
  atlasText: { ...typography.caption, color: colours.text },
  modeScroller: { flexGrow: 0, flexShrink: 0 },
  modeRow: { paddingHorizontal: 18, gap: 7, alignItems: 'center' },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: 'rgba(5,5,15,0.76)', borderWidth: 1, borderColor: colours.border },
  modeActive: { backgroundColor: '#302248', borderColor: '#8B72AA' },
  modeText: { ...typography.caption, color: colours.textMuted },
  modeTextActive: { color: colours.violetBright },
  windowRow: { alignSelf: 'flex-start', marginLeft: 18, marginTop: 8, flexDirection: 'row', gap: 6, padding: 5, borderRadius: radius.pill, backgroundColor: 'rgba(5,5,15,0.76)', borderWidth: 1, borderColor: colours.border },
  window: { minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  windowActive: { backgroundColor: 'rgba(86,232,255,0.16)' },
  windowText: { ...typography.caption, fontSize: 11, color: colours.textFaint },
  windowTextActive: { color: colours.cyan },
  emptyScroll: { flex: 1, marginBottom: 86 },
  emptyWrap: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 20 },
  emptyCard: { width: '100%', maxWidth: 410, overflow: 'hidden', borderRadius: 24, borderWidth: 1, borderColor: '#545271', backgroundColor: '#101126' },
  emptyArt: { position: 'absolute', width: '100%', height: '100%', opacity: 0.83 },
  emptyContent: { paddingVertical: 22, paddingHorizontal: 24, alignItems: 'center' },
  sealRing: { width: 64, height: 64, borderRadius: 32, borderWidth: 1, borderColor: '#8A809A', backgroundColor: '#141527', alignItems: 'center', justifyContent: 'center' },
  seal: { width: 58, height: 58 },
  emptyTitle: { ...typography.h2, color: colours.text, textAlign: 'center', marginTop: 12 },
  emptyBody: { ...typography.body, color: '#CDC9DF', textAlign: 'center', marginTop: 6, maxWidth: 320 },
  emptyAction: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 16, minHeight: 46, paddingHorizontal: 20, borderRadius: radius.pill, backgroundColor: '#483266', borderWidth: 1, borderColor: '#8973A7' },
  emptyActionText: { ...typography.bodyStrong, color: '#F6EFFC' },
  emptyHint: { ...typography.caption, textAlign: 'center', color: '#C9C6DA', marginTop: 14 },
  limitNotice: { position: 'absolute', left: 22, right: 22, bottom: 143, minHeight: 38, borderRadius: radius.pill, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: 'rgba(16,9,33,0.88)', borderWidth: 1, borderColor: 'rgba(255,200,107,0.24)' },
  limitNoticeText: { ...typography.caption, color: colours.textMuted },
  focusCard: { position: 'absolute', left: 16, right: 16, bottom: 100, minHeight: 132, borderRadius: radius.xl, backgroundColor: 'rgba(8,7,22,0.95)', borderWidth: 1, borderColor: colours.borderStrong, flexDirection: 'row', alignItems: 'center', padding: 12, gap: 8, ...shadows.glow },
  focusMain: { flex: 1, minWidth: 0 },
  focusMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  focusMood: { ...typography.overline, fontSize: 10 },
  focusMeta: { ...typography.caption, color: colours.textFaint, fontSize: 10, flexShrink: 1 },
  focusTitle: { ...typography.h3, color: colours.text, marginTop: 4 },
  focusSummary: { ...typography.caption, color: colours.textMuted, marginTop: 4, lineHeight: 17 },
  focusActions: { alignSelf: 'stretch', justifyContent: 'space-between', alignItems: 'center' },
  linkChip:{minHeight:44,justifyContent:'center',paddingHorizontal:8,borderRadius:9,borderWidth:1,borderColor:colours.border,backgroundColor:'#191A2C'},
  linkText:{...typography.caption,fontSize:11,color:colours.cyan},
  focusClose: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.04)' },
  focusEnter: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colours.violet },
  hint: { position: 'absolute', left: 20, right: 20, bottom: 101, flexDirection: 'row', justifyContent: 'center', gap: 7, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: 'rgba(4,4,12,0.74)' },
  hintText: { ...typography.caption, color: colours.textMuted },
});
