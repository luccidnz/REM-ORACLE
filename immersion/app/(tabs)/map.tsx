import {readingPresentation} from '@/core/analysis/readingPresentation';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, BackHandler, Platform, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View,useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router,useFocusEffect,useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { WebSafeIcon } from '@/components/ui/WebSafeIcon';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { CinematicDreamMap, type DreamMapRendererStatus } from '@/components/map/CinematicDreamMap';
import { LinearGradient } from 'expo-linear-gradient';
import { DreamPortal } from '@/components/map/DreamPortal';
import { ImmersiveMapContext } from '@/components/map/ImmersiveMapContext';
import { UniverseStudio } from '@/components/map/UniverseStudio';
import { ambienceGain,ambienceEnvelope,MATERIALS,type UniverseMaterial,type Soundscape } from '@/core/map/universePreferences';
import { useUniversePreferences } from '@/components/map/useUniversePreferences';
import { emptyDreamTrail, recordDreamTrail, trailDestination, pruneDreamTrail, unseenNeighbour, rememberVisit } from '@/core/map/explorationTrail';
import { selectMapDreams,scopedConnections,type CameraCommand } from '@/core/map/mapExploration';
import {formationColour} from '@/core/map/formationLabels';
import {dreamStep,horizonRoutes,immersiveKey,threadRoute} from '@/core/map/horizonNavigation';
import { directResonance,livingConstellations,formationMembers,focusFormationLayout } from '@/core/map/livingUniverse';
import { DreamAtlasPicker } from '@/components/map/DreamAtlasPicker';
import { rediscoverJourney } from '@/core/map/atlasDiscovery';
import {orbAppearance,orbFamilyLabels,orbColourName} from '@/core/map/orbAppearance';
import { MoodSeal } from '@/components/ui/MoodSeal';
import {VaultProtectionCard} from '@/components/ui/VaultProtectionCard';
import { formatDreamDate } from '@/utils/date';
import { dreamsSince,dateValue } from '@/core/map/riverOfTime';
import { RiverOfTime } from '@/components/map/RiverOfTime';
import { projectDreamsForView, type MapViewMode } from '@/core/map/views';
import { useDreamStore } from '@/stores/useDreamStore';
import { useEntitlements, useSettingsStore } from '@/stores/useSettingsStore';
import { colours, radius, shadows, typography } from '@/theme/tokens';
import { MOOD_PALETTE } from '@/core/analysis/lexicons';
import {currentFrameSample,type FrameMetrics,type ScopedFrameSample} from '@/core/map/frameMetrics';
import { mapRenderProfile } from '@/core/map/renderPolicy';
import { TESTER_TOOLS_ENABLED } from '@/config/runtimeProfile';
import { MAP_THEMES } from '@/components/map/theme';
import { OracleAlert } from '@/services/ui/OracleAlert';

const AUDIO_SOURCES:Record<Soundscape,number>={
 'beyond-the-waking-veil':require('../../assets/beyond_the_waking_veil.ogg'),
};
const MODES: Array<{ key: MapViewMode; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: 'universe', label: 'Universe', icon: 'planet-outline' },
  { key: 'constellations', label: 'Constellations', icon: 'git-network-outline' },
  { key: 'timeline', label: 'Timeline', icon: 'time-outline' },
];
const FINISH_LABELS:Record<UniverseMaterial,string>={original:'Natural',crystal:'Crystal',ethereal:'Ethereal',ember:'Ember'};
const WINDOWS = [
  { label: 'All', value: null },
  { label: '30D', value: 30 },
  { label: '90D', value: 90 },
  { label: '1Y', value: 365 },
] as const;

export default function DreamMapScreen() {
  const dreams = useDreamStore((state) => state.dreams);
  const vaultError=useDreamStore((state)=>state.error);
  const vaultLoading=useDreamStore(state=>state.loading);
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
  useEffect(()=>{if(typeof focus==='string'){setMode('universe');setWindowDays(null);setFocusedConstellation(null);setSecondaryMembers(false);setQuiet(false);setSelectedDream(focus);router.setParams({focus:undefined});}},[focus,setSelectedDream]);
  const [rendererStatus, setRendererStatus] = useState<DreamMapRendererStatus>('waiting');
  const [rendererDetail, setRendererDetail] = useState<string | null>(null);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const lastFrameMetrics=useRef<ScopedFrameSample|null>(null);
  const [frameSnapshot,setFrameSnapshot]=useState<FrameMetrics|null>(null);
  const [atlasOpen, setAtlasOpen] = useState(false);
  const [atlasConnected,setAtlasConnected]=useState(false);
  const [atlasSignatureQuery,setAtlasSignatureQuery]=useState('');
  const [controlsExpanded,setControlsExpanded]=useState(false);
  const [quiet,setQuiet]=useState(false);
  const [wayfinding,setWayfinding]=useState(false);
  const [horizonHeaderHeight,setHorizonHeaderHeight]=useState(0);
  const [immersive,setImmersive]=useState(false);
  const setMapImmersive=useContext(ImmersiveMapContext);
  useFocusEffect(useCallback(()=>()=>{setImmersive(false);setWayfinding(false);setMapImmersive(false);},[setMapImmersive]));
  const [trail,setTrail]=useState(emptyDreamTrail);
  const [visited,setVisited]=useState<string[]>([]);
  const rediscoveryHistory=useRef<string[]>([]);
  const [cameraCommand,setCameraCommand]=useState<CameraCommand|null>(null);
  const command=(kind:CameraCommand['kind'])=>setCameraCommand(previous=>({kind,sequence:(previous?.sequence??0)+1}));
  const {height,width,fontScale}=useWindowDimensions();
  const compactDock=width>=300&&fontScale<=1.2;
  const compactLandscape=width>=480&&width>height&&height<560;
  const wideMap=width>=860&&width>height&&height>=560;
  const horizontalMap=compactLandscape||wideMap;
  const sideWidth=wideMap?Math.min(420,Math.max(310,Math.round(width*.31))):Math.min(192,Math.max(176,Math.round(width*.25)));
  const insets=useSafeAreaInsets();

  const [studioOpen,setStudioOpen]=useState(false);
  const [materialPreview,setMaterialPreview]=useState<UniverseMaterial|null>(null);
  const comparing=materialPreview!==null;
  useEffect(()=>{if(studio==='open'){setStudioOpen(true);router.setParams({studio:undefined});}},[studio]);
  const [focusedConstellation,setFocusedConstellation]=useState<string|null>(null);
  const [secondaryMembers,setSecondaryMembers]=useState(false);
  const [portalId,setPortalId]=useState<string|null>(null);
  const [phenomenonActive,setPhenomenonActive]=useState(false);
  const [phenomenonDetails,setPhenomenonDetails]=useState(false);
  useEffect(()=>{setPhenomenonDetails(false);},[phenomenonActive,selectedDreamId,mode]);
  const universe=useUniversePreferences();
  const displayedMaterial=materialPreview??universe.value.material;
  useEffect(()=>{setMaterialPreview(null);},[mode]);
  useFocusEffect(useCallback(()=>()=>setMaterialPreview(null),[]));
  const [sceneActive, setSceneActive] = useState(true);
  useFocusEffect(useCallback(() => {
    setSceneActive(AppState.currentState !== 'background' && AppState.currentState !== 'inactive');
    const syncActive=(state=AppState.currentState)=>setSceneActive(state!=='background'&&state!=='inactive'&&(Platform.OS!=='web'||typeof document==='undefined'||document.visibilityState!=='hidden'));
    const syncDocument=()=>syncActive();
    syncActive();
    const subscription = AppState.addEventListener('change', syncActive);
    if(Platform.OS==='web'&&typeof document!=='undefined')document.addEventListener('visibilitychange',syncDocument);
    return () => { subscription.remove();if(Platform.OS==='web'&&typeof document!=='undefined')document.removeEventListener('visibilitychange',syncDocument); setSceneActive(false); };
  }, []));
  const player = useAudioPlayer(AUDIO_SOURCES[universe.value.soundscape]);
  const playbackStatus=useAudioPlayerStatus(player);
  const soundBusyRef=useRef(false);
  const [soundBusy,setSoundBusy]=useState(false);
  const fadeTimer=useRef<ReturnType<typeof setInterval>|null>(null);
  const desiredVolume=useRef(universe.value.volume);desiredVolume.current=universe.value.volume;
  const fadeGeneration=useRef(0);
  const playingOwner=useRef<typeof player|null>(null);
  const stopFade=useCallback(()=>{fadeGeneration.current++;if(fadeTimer.current!==null){clearInterval(fadeTimer.current);fadeTimer.current=null;}},[]);
  const startAmbience=useCallback(()=>{
    if(playingOwner.current===player&&player.playing)return;
    stopFade();
    if(playingOwner.current&&playingOwner.current!==player){try{playingOwner.current.volume=0;}catch{/* old player disposed */}try{playingOwner.current.pause();}catch{/* old player disposed */}}
    playingOwner.current=null;player.loop=true;player.volume=0;player.play();playingOwner.current=player;
    const generation=fadeGeneration.current,started=Date.now();
    const timer=setInterval(()=>{
      if(generation!==fadeGeneration.current||playingOwner.current!==player){clearInterval(timer);return;}
      try{const progress=Math.min(1,(Date.now()-started)/660);player.volume=ambienceEnvelope(desiredVolume.current,progress);if(progress>=1)stopFade();}catch{stopFade();}
    },55);
    fadeTimer.current=timer;
  },[player,stopFade]);
  const pauseAmbience=useCallback(()=>{
    if(playingOwner.current===player){stopFade();playingOwner.current=null;}
    try{player.volume=0;}catch{/* player disposed */}
    try{player.pause();}catch{/* player disposed */}
  },[player,stopFade]);

  const nodeLimit = entitlements.limits['map.nodes'];
  const constellationLimit = entitlements.limits['map.constellationFocus'];
  const timelineUnlocked = entitlements.limits['map.timeline'] === true;
  const premiumThemesUnlocked = entitlements.limits['themes.premium'] === true;

  const eligibleDreams=useMemo(()=>{
    const now=new Date();const today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    const inWindow=mode==='timeline'?dreamsSince(dreams,windowDays,today):dreams;
    return selectMapDreams(inWindow,selectedDreamId,nodeLimit,mode==='constellations'?constellationLimit:undefined);
  },[constellationLimit,dreams,mode,nodeLimit,selectedDreamId,windowDays]);

  const constellation = useMemo(()=>mode==='constellations'?livingConstellations(eligibleDreams,typeof constellationLimit==='number'&&Number.isFinite(constellationLimit)?constellationLimit:8):null,[eligibleDreams,mode,constellationLimit]);
  const visibleDreams=useMemo(()=>constellation?.dreams??projectDreamsForView(eligibleDreams,mode),[constellation,eligibleDreams,mode]);
  const formation=constellation?.groups.find(g=>g.key===focusedConstellation);
  const sceneDreams=useMemo(()=>{const members=formationMembers(visibleDreams,formation,secondaryMembers);return formation?focusFormationLayout(members,formation.key):members;},[formation,secondaryMembers,visibleDreams]);
  useEffect(()=>{if(!sceneDreams.length||rendererStatus==='error'||vaultError)setMaterialPreview(null);},[sceneDreams.length,rendererStatus,vaultError]);
  const immersiveAvailable=mode!=='timeline'&&sceneDreams.length>0&&rendererStatus==='ready'&&!vaultError&&!vaultLoading&&!comparing;
  const immersiveActive=immersive&&quiet&&immersiveAvailable&&sceneActive;
  useEffect(()=>{setMapImmersive(immersiveActive);return()=>setMapImmersive(false);},[immersiveActive,setMapImmersive]);
  useEffect(()=>{if(!quiet||!immersiveAvailable)setImmersive(false);},[quiet,immersiveAvailable]);
  useEffect(()=>{
    if(!immersiveActive||portalId||Platform.OS==='web')return;
    const back=BackHandler.addEventListener('hardwareBackPress',()=>{setImmersive(false);return true;});
    return()=>back.remove();
  },[immersiveActive,portalId]);
  const sceneGroups=useMemo(()=>formation?[{...formation,ids:sceneDreams.map(d=>d.id)}]:constellation?.groups,[formation,sceneDreams,constellation]);
  useEffect(()=>{if(focusedConstellation&&!formation){setFocusedConstellation(null);setSecondaryMembers(false);}},[focusedConstellation,formation]);
  const renderProfile = useMemo(() => mapRenderProfile(mapQuality, sceneDreams.length), [mapQuality, sceneDreams.length]);

  const visibleIds = useMemo(() => new Set(sceneDreams.map((dream) => dream.id)), [sceneDreams]);
  useEffect(()=>{if(selectedDreamId&&!visibleIds.has(selectedDreamId)&&dreams.length>0)setSelectedDream(null);},[selectedDreamId,visibleIds,dreams.length,setSelectedDream]);
  const visibleConnections = useMemo(
    () => scopedConnections(connections,visibleIds),
    [connections, visibleIds],
  );
  const performanceScope=useMemo(()=>JSON.stringify([mode,mapTheme,renderProfile.effectiveQuality,displayedMaterial,universe.value.waves,universe.value.drift,reduceMotion,comparing,focusedConstellation,selectedDreamId,sceneDreams.map(d=>[d.id,d.position.x,d.position.y,d.position.z]),visibleConnections.map(e=>[e.fromDreamId,e.toDreamId,e.score])]),[mode,mapTheme,renderProfile.effectiveQuality,displayedMaterial,universe.value.waves,universe.value.drift,reduceMotion,comparing,focusedConstellation,selectedDreamId,sceneDreams,visibleConnections]);
  const recordFrameMetrics=useCallback((sample:FrameMetrics)=>{lastFrameMetrics.current={scope:performanceScope,sample};},[performanceScope]);
  const modeCaption = useMemo(() => {
    if (mode === 'timeline' && visibleDreams.length) {
      const dates=visibleDreams.map(d=>d.dreamDate).filter(d=>dateValue(d)!==null).sort();
      if(!dates.length)return 'Recorded dates unavailable';
      const first=dates[0]!,last=dates.at(-1)!;
      const unknown=visibleDreams.length-dates.length;
      return (first===last?first:`${first}  →  ${last}`)+(unknown?` · ${unknown} undated`:'');
    }
    if (mode === 'constellations' && visibleDreams.length) {
      const count=constellation?.groups.length??0;
      return formation?`${sceneDreams.length} ${sceneDreams.length===1?'dream':'dreams'} in formation · ${visibleConnections.length} ${visibleConnections.length===1?'thread':'threads'}`:`${count} recurring ${count===1?'constellation':'constellations'} · ${visibleConnections.length} ${visibleConnections.length===1?'thread':'threads'}`;
    }
    return `${visibleDreams.length} ${visibleDreams.length === 1 ? 'dream' : 'dreams'} · ${visibleConnections.length} ${visibleConnections.length === 1 ? 'thread' : 'threads'}`;
  }, [mode, visibleDreams, visibleConnections.length,constellation,formation,sceneDreams.length]);

  const selectedDream = useMemo(() => sceneDreams.find((dream) => dream.id === selectedDreamId) ?? null, [selectedDreamId, sceneDreams]);
  const selectedSummary=useMemo(()=>{
    if(!selectedDream)return '';
    try{return readingPresentation(selectedDream).analysis.summary;}catch{return selectedDream.analysis.summary;}
  },[selectedDream]);
  const horizonDestinations=useMemo(()=>horizonRoutes(sceneDreams,visibleConnections,selectedDreamId,visited),[sceneDreams,visibleConnections,selectedDreamId,visited]);
  const horizonActive=wayfinding&&quiet&&Boolean(selectedDream)&&mode!=='timeline'&&rendererStatus==='ready'&&!comparing;
  useEffect(()=>{if(!quiet||!selectedDream||mode==='timeline'||rendererStatus==='error')setWayfinding(false);},[quiet,selectedDream,mode,rendererStatus]);

  useEffect(()=>{if(portalId&&(!sceneActive||selectedDream?.id!==portalId))setPortalId(null);},[portalId,sceneActive,selectedDream?.id]);
  const selectedAppearance=useMemo(()=>selectedDream?orbAppearance(selectedDream.id):null,[selectedDream?.id]);
  const selectedNeighbours=useMemo(()=>{const scores=directResonance(visibleConnections,selectedDreamId);return sceneDreams.filter(d=>scores.has(d.id)).sort((a,b)=>(scores.get(b.id)??0)-(scores.get(a.id)??0)||a.id.localeCompare(b.id));},[visibleConnections,selectedDreamId,sceneDreams]);
  const dreamLookup=useMemo(()=>new Map(dreams.map(d=>[d.id,d])),[dreams]);
  const previousDream=trailDestination(trail,-1,visibleIds,selectedDreamId);
  const forwardDream=trailDestination(trail,1,visibleIds,selectedDreamId);
  const navigateTrail=(direction:-1|1)=>{
    const destination=trailDestination(trail,direction,visibleIds,selectedDreamId);
    if(!destination)return;
    setTrail({...trail,cursor:destination.cursor});setQuiet(false);setSelectedDream(destination.id);
  };
  const nextEcho=unseenNeighbour(selectedNeighbours,visited,selectedDreamId,previousDream?.id??null);
  useEffect(()=>{if(selectedDreamId&&visibleIds.has(selectedDreamId)){setTrail(old=>recordDreamTrail(old,selectedDreamId));setVisited(old=>rememberVisit(old,selectedDreamId));}},[selectedDreamId,visibleIds]);
  useEffect(()=>{setTrail(old=>pruneDreamTrail(old,new Set(dreamLookup.keys())));setVisited(old=>old.filter(id=>dreamLookup.has(id)));rediscoveryHistory.current=rediscoveryHistory.current.filter(id=>dreamLookup.has(id));},[dreamLookup]);
  const selectedConnectionCount = useMemo(() => selectedDream
    ? visibleConnections.filter((connection) => connection.fromDreamId === selectedDream.id || connection.toDreamId === selectedDream.id).length
    : 0, [selectedDream, visibleConnections]);

  useFocusEffect(useCallback(() => { void hydrate(); return()=>setPortalId(null); }, [hydrate]));

  const updateRendererStatus = useCallback((status: DreamMapRendererStatus, detail?: string) => {
    if(status==='error'){
      setQuiet(false);
      setPhenomenonDetails(false);
      setPhenomenonActive(false);
    }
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
    if(fadeTimer.current===null)player.volume = soundEnabled&&sceneActive&&!portalId&&!vaultError&&playingOwner.current===player?ambienceGain(universe.value.volume):0;
    void setAudioModeAsync({ playsInSilentMode: true }).catch(()=>undefined);
  }, [player,universe.value.volume,soundEnabled,sceneActive,portalId,vaultError]);

  useFocusEffect(useCallback(() => {
    try {if (universe.ready && soundEnabled && sceneActive && !portalId && !vaultError) startAmbience();}catch{/* autoplay can be restricted by the browser */}
    return pauseAmbience;
  }, [startAmbience,pauseAmbience,soundEnabled,sceneActive,portalId,universe.ready,universe.value.soundscape,vaultError]));

  const selectDream = useCallback((dream: (typeof dreams)[number],stayHorizon=false) => {
    if(!stayHorizon)setQuiet(false);
    setSelectedDream(dream.id);
    if (hapticsEnabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(()=>undefined);
  },[setSelectedDream,hapticsEnabled]);

  type Walk={route:ReturnType<typeof threadRoute>;index:number;playing:boolean;preview:boolean;scope:string};
  const [walk,setWalk]=useState<Walk|null>(null);
  const walkScope=useMemo(()=>JSON.stringify([mode,focusedConstellation,secondaryMembers,windowDays,reduceMotion,
    sceneDreams.map(d=>d.id),visibleConnections.map(e=>[e.fromDreamId,e.toDreamId,e.score,e.reasons,e.sharedSymbols])]),
    [mode,focusedConstellation,secondaryMembers,windowDays,reduceMotion,sceneDreams,visibleConnections]);
  const walking=walk&&walk.scope===walkScope&&walk.route[walk.index]?.id===selectedDreamId&&
    sceneActive&&immersiveAvailable&&!quiet&&!portalId&&!studioOpen&&!atlasOpen&&!controlsExpanded?walk:null;
  const nextStop=walking?.route[walking.index+1];
  const freshWalk=horizonDestinations.some(d=>!visited.includes(d.id));
  const startWalk=()=>{
    if(!selectedDreamId)return;
    const route=threadRoute(sceneDreams,visibleConnections,selectedDreamId,freshWalk?visited:[]);
    if(route.length){
      setPhenomenonDetails(false);
      setWalk({route,index:0,playing:!reduceMotion,preview:false,scope:walkScope});
    }
  };
  const walkStep=useCallback((direction:-1|1,automatic=false)=>{
    if(!walking)return;
    const index=walking.index+direction;
    const stop=walking.route[index];
    if(!stop)return;
    const dream=sceneDreams.find(d=>d.id===stop.id);
    if(!dream){setWalk(null);return;}
    setWalk({...walking,index,preview:false,playing:automatic&&index<walking.route.length-1});
    selectDream(dream);
  },[walking,sceneDreams,selectDream]);
  useEffect(()=>{
    if(!walking){if(walk)setWalk(null);return;}
    if(!walking.playing||!nextStop)return;
    const timer=setTimeout(()=>{
      if(walking.preview)walkStep(1,true);
      else setWalk({...walking,preview:true});
    },walking.preview?1200:2600);
    return ()=>clearTimeout(timer);
  },[walk,walking,nextStop,walkStep]);
  useEffect(()=>{
    if(!walking)return;
    const exit=()=>{setWalk(null);return true;};
    if(Platform.OS==='web'&&typeof window!=='undefined'){
      const key=(e:KeyboardEvent)=>{if(e.key==='Escape')exit();};
      window.addEventListener('keydown',key);
      return ()=>window.removeEventListener('keydown',key);
    }
    const sub=BackHandler.addEventListener('hardwareBackPress',exit);
    return ()=>sub.remove();
  },[walking]);

  const stepDream=(direction:-1|1)=>{
    const target=dreamStep(sceneDreams,selectedDreamId,direction);
    if(target)selectDream(target,true);
  };
  useFocusEffect(useCallback(()=>{
    if(Platform.OS!=='web'||!immersiveActive||portalId||atlasOpen||studioOpen||controlsExpanded||diagnosticsOpen)return;
    const keydown=(event:KeyboardEvent)=>{
      if(event.target instanceof Element&&event.target.closest('input,textarea,select,[contenteditable="true"],[role="textbox"],[role="slider"],[role="dialog"]'))return;
      const action=immersiveKey(event);
      if(!action)return;
      event.preventDefault();
      if(action==='exit')setImmersive(false);
      else if(action==='previous'||action==='next')stepDream(action==='previous'?-1:1);
      else command(action);
    };
    window.addEventListener('keydown',keydown);
    return()=>window.removeEventListener('keydown',keydown);
  },[immersiveActive,portalId,atlasOpen,studioOpen,controlsExpanded,diagnosticsOpen,sceneDreams,selectedDreamId,hapticsEnabled,setSelectedDream]));

  const rediscoverWithin=(pool:readonly (typeof dreams)[number][])=>{
    const result=rediscoverJourney(pool,visited,rediscoveryHistory.current,selectedDreamId);
    rediscoveryHistory.current=result.history;
    if(result.dream)selectDream(result.dream);
  };

  const selectMode = (next: MapViewMode) => {
    if (next === 'timeline' && !timelineUnlocked) {
      router.push('/paywall');
      return;
    }
    if(next===mode)return;
    setSelectedDream(null);
    setFocusedConstellation(null);
    setSecondaryMembers(false);
    setTrail(emptyDreamTrail());
    setMode(next);
    if (hapticsEnabled) void Haptics.selectionAsync().catch(()=>undefined);
  };

  const retrySound=()=>{if(soundEnabled&&sceneActive&&!portalId&&!vaultError&&universe.ready){try{startAmbience();}catch{OracleAlert.alert('Sound playback unavailable','Try playback again, or keep ambience muted.');}}};
  const toggleSound = async () => {
    if(soundBusyRef.current||!universe.ready)return;
    soundBusyRef.current=true;setSoundBusy(true);
    const next = !soundEnabled;
    try {
      if(next&&sceneActive&&!portalId&&!vaultError)startAmbience();else pauseAmbience();
      await updateSetting('soundEnabled', next);
      if (hapticsEnabled) void Haptics.selectionAsync().catch(()=>undefined);
    } catch(error) {try{if(soundEnabled&&sceneActive&&!portalId&&!vaultError)startAmbience();else pauseAmbience();}catch{}OracleAlert.alert('Sound setting unavailable',error instanceof Error?error.message:'Unable to save sound preference.');}
    finally{soundBusyRef.current=false;setSoundBusy(false);}
  };

  const phoneFocus=!horizontalMap&&mode==='universe'&&width<760;
  // Reserve room for the dream title. Smaller screens retain labelled history in Details.
  const showPhoneHistory=phoneFocus&&!phenomenonDetails&&width>=400&&fontScale<=1.15&&Boolean(previousDream||forwardDream);
  const sidePanel=horizontalMap&&!quiet&&(!!selectedDream||comparing||fontScale>1.2||width<540);
  const compactQuietControls=compactLandscape||(width<360&&fontScale<=1.2);
  const inlineLandscape=horizontalMap&&!quiet&&!sidePanel;
  const travelControls=selectedDream?(
    <View testID="immersive-travel" style={styles.travel}>
      {sceneDreams.length>1?<Pressable accessibilityRole="button" accessibilityLabel="Previous visible dream" onPress={()=>stepDream(-1)} style={styles.cameraButton}><Text style={styles.cameraGlyph}>←</Text></Pressable>:null}
      <Pressable testID="horizon-current" accessibilityRole="button" accessibilityLabel={'Enter current dream '+selectedDream.title} onPress={()=>setPortalId(selectedDream.id)} style={styles.horizonCurrent}>
        <View style={styles.horizonTitleCopy}>
          <Text numberOfLines={1} accessibilityLiveRegion="polite" style={styles.horizonTitle}>{selectedDream.title}</Text>
          <Text numberOfLines={1} style={styles.horizonSubtitle}>{sceneDreams.indexOf(selectedDream)+1} / {sceneDreams.length} · {horizonActive?'Horizon':'Enter dream'}</Text>
        </View>
        <Text style={styles.horizonArrow}>↗</Text>
      </Pressable>
      {sceneDreams.length>1?<Pressable accessibilityRole="button" accessibilityLabel="Next visible dream" onPress={()=>stepDream(1)} style={styles.cameraButton}><Text style={styles.cameraGlyph}>→</Text></Pressable>:null}
    </View>
  ):<Pressable accessibilityRole="button" accessibilityLabel="Browse visible dreams" onPress={()=>stepDream(1)} style={styles.atlasButton}><Text style={styles.atlasText}>Browse →</Text></Pressable>;
  const mapControls=walking?<View testID="thread-walk" style={{backgroundColor:'#101323',padding:8,gap:4}}>
    <Text numberOfLines={1} style={styles.compactEncounterName}>{selectedDream?.title}</Text>
    <Text accessibilityLiveRegion="polite" numberOfLines={2} style={[styles.linkText,{color:(nextStop??walking.route[walking.index]!).colour}]}>
      {nextStop?`Thread Walk · ${walking.index+1}/${walking.route.length} · ${nextStop.reason} →`:
        `Walk complete · ${walking.route.length} dreams · ${[...new Set(walking.route.slice(1).map(s=>s.reason))].join(' · ')}`}
    </Text>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:4}}>
      {walking.index>0?<Pressable accessibilityRole="button" accessibilityLabel="Previous thread stop" onPress={()=>walkStep(-1)} style={styles.compactEncounterButton}><Text style={styles.linkText}>←</Text></Pressable>:null}
      {nextStop&&!reduceMotion?<Pressable accessibilityRole="button" onPress={()=>setWalk({...walking,playing:!walking.playing,preview:false})} style={styles.compactEncounterButton}><Text style={styles.linkText}>{walking.playing?'Pause':'Resume'}</Text></Pressable>:null}
      {nextStop?<Pressable accessibilityRole="button" accessibilityLabel="Next thread stop" onPress={()=>walkStep(1)} style={styles.compactEncounterButton}><Text style={styles.linkText}>Next →</Text></Pressable>:null}
      <Pressable accessibilityRole="button" accessibilityLabel="Exit thread walk" onPress={()=>setWalk(null)} style={styles.compactEncounterButton}><Text style={styles.linkText}>Exit</Text></Pressable>
    </View>
  </View>:<>
      {(mode!=='timeline'&&visibleDreams.length>0&&rendererStatus!=='error'||TESTER_TOOLS_ENABLED&&!quiet)?<View testID="map-camera-strip" style={[styles.cameraStrip,compactLandscape&&quiet&&styles.quietLandscapeCamera,inlineLandscape&&styles.inlineCamera,immersiveActive&&styles.clearCamera]}>
      {!quiet&&mode!=='timeline'&&visibleDreams.length>0&&!horizontalMap&&width>=360&&fontScale<=1.2?<Text style={styles.cameraHint}>Orbit · pinch · explore</Text>:null}
        {mode!=='timeline'&&visibleDreams.length>0&&rendererStatus!=='error'?<View testID="camera-rail" style={[styles.cameraDock,compactLandscape&&styles.boundedCameraDock]}>{(['in','out','reset',...(quiet?['left','right'] as const:[])] as const).map(kind=><Pressable key={kind} accessibilityRole="button" accessibilityLabel={kind==='in'?'Zoom in':kind==='out'?'Zoom out':kind==='left'?'Orbit left':kind==='right'?'Orbit right':'Recentre map'} onPress={()=>{if(kind==='reset'){setSelectedDream(null);setFocusedConstellation(null);setSecondaryMembers(false);}command(kind);}} style={styles.cameraButton}><Text style={styles.cameraGlyph}>{kind==='in'?'+':kind==='out'?'−':kind==='left'?'‹':kind==='right'?'›':'◎'}</Text></Pressable>)}</View>:null}
      {TESTER_TOOLS_ENABLED&&!quiet?<Pressable accessibilityRole="button" accessibilityLabel="Controls" onPress={()=>{setDiagnosticsOpen(false);setControlsExpanded(true);}} style={styles.cameraButton}><WebSafeIcon name="bug-outline" size={18} color={colours.textMuted}/></Pressable>:null}
      </View>:null}
      {comparing&&mode!=='timeline'&&sceneDreams.length>0?<View testID="material-comparison" style={[styles.comparePanel,compactLandscape&&{padding:5,gap:2}]}><Text style={styles.atlasText}>Live material comparison · same dream shapes</Text><View style={styles.compareRow}>{MATERIALS.map(m=><Pressable key={m} accessibilityRole="button" accessibilityLabel={'Preview '+FINISH_LABELS[m]} accessibilityState={{selected:materialPreview===m}} onPress={()=>setMaterialPreview(m)} style={[styles.compareButton,materialPreview===m&&styles.modeActive]}><Text style={styles.atlasText}>{FINISH_LABELS[m]}</Text></Pressable>)}</View><View style={styles.compareRow}><Pressable accessibilityRole="button" onPress={()=>{setMaterialPreview(null);setStudioOpen(true);}} style={styles.compareButton}><Text style={styles.atlasText}>Cancel preview</Text></Pressable><Pressable accessibilityRole="button" onPress={()=>{if(materialPreview)universe.update({material:materialPreview});setMaterialPreview(null);setStudioOpen(true);}} style={[styles.compareButton,styles.modeActive]}><Text style={styles.atlasText}>Apply material</Text></Pressable></View><Text style={styles.hintText}>Preview only until Apply. Motion is paused for comparison.</Text></View>:null}
      {!quiet&&!comparing?<View testID="map-footer" style={[styles.bottomPanel,compactLandscape&&styles.landscapeFooter,inlineLandscape&&styles.inlineFooter]}>
        {selectedDream&&phoneFocus?<View testID={phenomenonDetails?'phone-dream-strip':'dream-focus'} style={styles.phoneStrip}>
          <Pressable accessibilityRole="button" accessibilityLabel={'Enter '+selectedDream.title}
            onPress={()=>setPortalId(selectedDream.id)} style={styles.phonePortal}>
            {width>=350&&fontScale<=1.3&&(!showPhoneHistory||width>=480)?<MoodSeal dreamId={selectedDream.id} size={34}/>:null}
            <View style={styles.focusMain}>
              <Text numberOfLines={1} style={styles.compactEncounterName}>{selectedDream.title}</Text>
              <Text numberOfLines={1} style={[styles.focusMeta,{color:colours.cyan}]}>{selectedDream.isLucid?'Lucid · ':''}Enter dream →</Text>
            </View>
          </Pressable>
          {showPhoneHistory&&previousDream?
            <Pressable accessibilityRole="button" accessibilityLabel="Return to previous dream"
              onPress={()=>navigateTrail(-1)} style={styles.compactEncounterButton}>
              <WebSafeIcon name="chevron-back" size={20} color={colours.text}/>
            </Pressable>:null}
          {showPhoneHistory&&forwardDream?
            <Pressable accessibilityRole="button" accessibilityLabel="Forward to next dream in trail"
              onPress={()=>navigateTrail(1)} style={styles.compactEncounterButton}>
              <WebSafeIcon name="chevron-forward" size={20} color={colours.text}/>
            </Pressable>:null}
          {nextEcho&&width>=360&&fontScale<=1.15&&!phenomenonDetails?
            <Pressable accessibilityRole="button" accessibilityLabel="Follow echo" onPress={()=>selectDream(nextEcho)} style={styles.compactEncounterButton}>
              <Text style={styles.linkText}>Echo →</Text>
            </Pressable>:null}
          <Pressable accessibilityRole="button" accessibilityLabel={phenomenonDetails?'Minimise dream details':'Expand dream details'}
            aria-expanded={phenomenonDetails} accessibilityState={{expanded:phenomenonDetails}} onPress={()=>setPhenomenonDetails(open=>!open)} style={styles.compactEncounterButton}>
            {width>=320&&fontScale<=1.3?<Text style={styles.linkText}>{phenomenonDetails?'Less':'Details'}</Text>:
              <Text style={{fontSize:18,color:colours.text}}>{phenomenonDetails?'−':'+'}</Text>}
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Close dream focus" onPress={()=>setSelectedDream(null)} style={styles.focusClose}>
            <WebSafeIcon name="close" size={18} color={colours.textMuted}/>
          </Pressable>
        </View>:null}
        {selectedDream&&phoneFocus&&!phenomenonDetails?null:selectedDream&&phenomenonActive&&!wideMap&&!phenomenonDetails?<View testID="dream-focus" style={styles.compactEncounterFocus}>
          <Pressable accessibilityRole="button" accessibilityLabel={'Enter '+selectedDream.title} onPress={()=>setPortalId(selectedDream.id)} style={[styles.compactEncounterTitle,compactLandscape&&{flexBasis:64}]}>
            <Text numberOfLines={1} style={styles.compactEncounterName}>{selectedDream.title}</Text>
            <Text numberOfLines={1} style={styles.focusMeta}>{selectedDream.isLucid?'Lucid · ':''}Tap to enter dream</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Expand dream details" onPress={()=>setPhenomenonDetails(true)} style={styles.compactEncounterButton}><Text style={styles.linkText}>Details</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Close dream focus" onPress={()=>setSelectedDream(null)} style={styles.focusClose}><WebSafeIcon name="close" size={18} color={colours.textMuted}/></Pressable>
        </View>:selectedDream?<ScrollView nestedScrollEnabled scrollEnabled={!wideMap} style={wideMap?{flexGrow:0,minWidth:0}:compactLandscape?{maxHeight:Math.max(100,height*.45),flexGrow:0,minWidth:0}:{maxHeight:phoneFocus?Math.max(80,Math.min(180,height*.25-26)):Math.max(100,Math.min(200,height*.255))}} keyboardShouldPersistTaps="handled">
        {!quiet&&selectedDream ? (
          <View testID="dream-focus" style={[styles.focusCard,phoneFocus&&styles.phoneDetails,wideMap&&{flexDirection:"column",alignItems:"stretch"}]}>
            {!phoneFocus?<MoodSeal dreamId={selectedDream.id} size={wideMap?68:44} />:null}
            <View style={[styles.focusMain,(wideMap||phoneFocus)&&{flex:0,flexBasis:"auto"}]}>
            <Pressable accessibilityRole="button" accessibilityLabel={'Enter '+selectedDream.title} onPress={() => setPortalId(selectedDream.id)}>
              <View style={styles.focusMetaRow}>
                <Text style={[styles.focusMood, { color: MOOD_PALETTE[selectedDream.analysis.dominantMood].glow }]}>{MOOD_PALETTE[selectedDream.analysis.dominantMood].label.toUpperCase()}</Text>
                <Text style={styles.focusMeta}>{selectedConnectionCount} {selectedConnectionCount === 1 ? 'visible link' : 'visible links'}{selectedDream.isLucid ? ' · LUCID' : ''}</Text>
              </View>
              <Text style={styles.focusTitle}>{selectedDream.title}</Text>
              {selectedAppearance?<Text style={[styles.focusMeta,{color:selectedAppearance.glow}]}>{orbFamilyLabels[selectedAppearance.family]} · {orbColourName(selectedAppearance.paletteIndex)}</Text>:null}
              <Text numberOfLines={2} style={styles.focusSummary}>{mode === 'timeline'
                ? formatDreamDate(selectedDream.dreamDate)
                : mode === 'constellations' && selectedDream.analysis.symbols.length
                  ? selectedDream.analysis.symbols.slice(0, 3).map((symbol) => symbol.label).join(' · ')
                  : selectedSummary}</Text>
            </Pressable>
            {selectedNeighbours.length?<View style={{flexDirection:'row',flexWrap:'wrap',gap:6,marginTop:5}}><Pressable accessibilityRole="button" onPress={()=>{if(nextEcho)selectDream(nextEcho);}} style={styles.linkChip}><Text numberOfLines={1} style={styles.linkText}>Follow echo →</Text></Pressable><Pressable accessibilityRole="button" onPress={()=>{setAtlasSignatureQuery('');setAtlasConnected(true);setAtlasOpen(true);}} style={styles.linkChip}><Text style={styles.linkText}>Echoes ({selectedNeighbours.length})</Text></Pressable></View>:null}
            {mode!=='timeline'&&horizonDestinations.length>0&&rendererStatus==='ready'?<Pressable accessibilityRole="button" accessibilityLabel="Explore dream horizon" onPress={()=>{setWayfinding(true);setQuiet(true);}} style={[styles.linkChip,styles.horizonEntry]}><Text style={[styles.linkText,{color:colours.cyan}]}>✧ Explore horizon</Text></Pressable>:null}
            {mode!=='timeline'&&horizonDestinations.length>0&&rendererStatus==='ready'?<Pressable accessibilityRole="button" accessibilityLabel="Start thread walk" onPress={startWalk} style={[styles.linkChip,styles.horizonEntry]}><Text style={styles.linkText}>{freshWalk?'Thread Walk':'Thread Walk · replay'}</Text></Pressable>:null}
            {selectedAppearance?<Pressable accessibilityRole="button" accessibilityLabel="Browse this astral form" onPress={()=>{setAtlasConnected(false);setAtlasSignatureQuery('form:'+selectedAppearance.family);setAtlasOpen(true);}} style={[styles.linkChip,{alignSelf:'flex-start',marginTop:5}]}><Text style={styles.linkText}>Browse this form</Text></Pressable>:null}
            {previousDream||forwardDream?<View style={{flexDirection:'row',flexWrap:'wrap',gap:6,marginTop:5}}>{previousDream?<Pressable accessibilityRole="button" accessibilityLabel="Return to previous dream" onPress={()=>navigateTrail(-1)} style={[styles.linkChip,{maxWidth:'100%'}]}><Text numberOfLines={1} style={styles.linkText}>‹ {dreamLookup.get(previousDream.id)?.title??'Previous dream'}</Text></Pressable>:null}{forwardDream?<Pressable accessibilityRole="button" accessibilityLabel="Forward to next dream in trail" onPress={()=>navigateTrail(1)} style={[styles.linkChip,{maxWidth:'100%'}]}><Text numberOfLines={1} style={styles.linkText}>{dreamLookup.get(forwardDream.id)?.title??'Next dream'} ›</Text></Pressable>:null}</View>:null}
            </View>
            {!phoneFocus?<View style={[styles.focusActions,wideMap&&{flexDirection:"row"}]}>
              {phenomenonActive&&!wideMap?<Pressable accessibilityRole="button" accessibilityLabel="Minimise dream details" onPress={()=>setPhenomenonDetails(false)} style={styles.focusClose}><WebSafeIcon name="chevron-down" size={18} color={colours.textMuted}/></Pressable>:null}
              <Pressable accessibilityRole="button" style={styles.focusClose} onPress={() => setSelectedDream(null)} accessibilityLabel="Close dream focus"><WebSafeIcon name="close" size={18} color={colours.textMuted} /></Pressable>
              <Pressable accessibilityRole="button" style={styles.focusEnter} onPress={() => setPortalId(selectedDream.id)} accessibilityLabel="Enter dream portal"><WebSafeIcon name="arrow-forward" size={20} color={colours.white} /></Pressable>
            </View>:null}
          </View> ) : null}
        </ScrollView>:null}
        <View style={[styles.dock,compactDock&&styles.compactDock,sidePanel&&styles.landscapeDock,wideMap&&sidePanel&&{paddingTop:6},inlineLandscape&&styles.inlineDock]}>
          {visibleDreams.length>0?<><Pressable accessibilityRole="button" onPress={()=>{setAtlasSignatureQuery('');setAtlasConnected(false);setAtlasOpen(true);}} style={[styles.dockButton,wideMap&&sidePanel&&{flexBasis:"45%"}]}><WebSafeIcon name="search-outline" size={17} color={colours.cyan}/><Text style={styles.dockText}>Dream Atlas</Text></Pressable><Pressable accessibilityRole="button" onPress={()=>rediscoverWithin(sceneDreams)} style={[styles.dockButton,wideMap&&sidePanel&&{flexBasis:"45%"}]}><WebSafeIcon name="sparkles" size={17} color={colours.amber}/><Text style={styles.dockText}>Rediscover</Text></Pressable><Pressable accessibilityRole="button" onPress={()=>setQuiet(true)} style={[styles.dockButton,wideMap&&sidePanel&&{flexBasis:"45%"}]}><WebSafeIcon name="eye-outline" size={17} color={colours.violetBright}/><Text style={styles.dockText}>Quiet view</Text></Pressable></>:null}
          <Pressable accessibilityRole="button" accessibilityLabel="Universe Studio" onPress={()=>setStudioOpen(true)} style={[styles.dockButton,wideMap&&sidePanel&&{flexBasis:"45%"}]}><WebSafeIcon name="settings-outline" size={17} color={colours.violetBright}/><Text style={styles.dockText}>{compactDock?'Studio':'Universe Studio'}</Text></Pressable>
        </View>
      </View>:null}
  </>;

  if(vaultError)return <SafeAreaView style={styles.root} edges={['top','left','right']}>
    <ScrollView contentContainerStyle={styles.emptyWrap}>
      <View accessibilityRole="alert" style={styles.emptyCard}>
        <Image accessible={false} source={require('../../assets/branding/veil.jpg')} resizeMode="cover" style={styles.emptyArt}/>
        <LinearGradient colors={['rgba(8,9,24,.75)','#0C0D20']} style={StyleSheet.absoluteFill}/>
        <View style={styles.emptyContent}>
          <WebSafeIcon name="shield-checkmark-outline" size={32} color={colours.amber}/>
          <Text style={styles.emptyTitle}>Dream universe unavailable</Text>
          <Text style={styles.emptyBody}>We couldn't verify the local vault. This is not evidence of an empty universe. Keep your existing storage intact.</Text>
          <Pressable accessibilityRole="button" style={styles.emptyAction} onPress={()=>router.push('/(tabs)/journal')}><Text style={styles.emptyActionText}>Open journal to retry</Text></Pressable>
        </View>
      </View>
    </ScrollView>
  </SafeAreaView>;
  return (
    <SafeAreaView testID={immersiveActive?'immersive-universe':'dream-map-screen'} style={styles.root} edges={immersiveActive?['top','left','right','bottom']:['top','left','right']}>
      <View testID="map-header" onLayout={event=>{if(wayfinding||immersiveActive){const h=Math.ceil(event.nativeEvent.layout.height);setHorizonHeaderHeight(old=>old===h?old:h);}}} pointerEvents={immersiveActive?'box-none':'auto'} style={[styles.topPanel,immersiveActive&&[styles.immersiveHeader,{top:insets.top,left:insets.left,right:insets.right}]]}>
      {quiet?<View testID="quiet-map-heading" pointerEvents={immersiveActive?'box-none':'auto'} style={[styles.headerActions,styles.quietLandscapeHeader]}><Pressable accessibilityRole="button" accessibilityLabel="Show map controls" onPress={()=>{setImmersive(false);setQuiet(false);}} style={styles.atlasButton}><Text style={styles.atlasText}>{compactQuietControls?'Controls':'Show map controls'}</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel={soundEnabled?'Mute dream ambience':'Play dream ambience'} disabled={soundBusy||!universe.ready} onPress={()=>void toggleSound()} style={styles.sound}><WebSafeIcon name={soundEnabled?'volume-medium':'volume-mute-outline'} size={21} color={colours.cyan}/></Pressable>{immersiveAvailable?<Pressable accessibilityRole="button" accessibilityLabel={immersiveActive?'Exit immersive universe':'Enter immersive universe'} accessibilityState={{selected:immersiveActive}} onPress={()=>setImmersive(v=>!v)} style={[compactQuietControls?styles.cameraButton:styles.atlasButton,immersiveActive&&styles.modeActive]}><Text style={compactQuietControls?styles.cameraGlyph:styles.atlasText}>{compactQuietControls?(immersiveActive?'×':'⛶'):(immersiveActive?'Exit immersive':'Immersive')}</Text></Pressable>:null}{compactLandscape?mapControls:null}{immersiveActive?travelControls:horizonActive&&selectedDream?<Pressable testID="horizon-current" accessibilityRole="button" accessibilityLabel={'Enter current dream '+selectedDream.title} onPress={()=>setPortalId(selectedDream.id)} style={styles.horizonCurrent}><View style={styles.horizonTitleCopy}><Text numberOfLines={1} style={styles.horizonTitle}>{selectedDream.title}</Text><Text numberOfLines={1} style={styles.horizonSubtitle}>{horizonDestinations.length?'Horizon · travel an echo':'Horizon · no visible echoes'}</Text></View><Text style={styles.horizonArrow}>↗</Text></Pressable>:null}</View>:<>
        <View testID={horizontalMap?"landscape-map-heading":"portrait-map-heading"} style={horizontalMap?styles.landscapeHeaderRow:undefined}>
        <View style={[styles.header,horizontalMap&&styles.landscapeHeader]}>
          <View style={styles.headerCopy}><Text style={[styles.title,horizontalMap&&styles.landscapeTitle]}>Dream Map</Text><Text style={styles.subtitle}>{modeCaption}</Text></View>
          <View style={styles.headerActions}>
            <Pressable accessibilityRole="button" accessibilityLabel={soundEnabled?'Mute dream ambience':'Play dream ambience'} disabled={soundBusy||!universe.ready} onPress={()=>void toggleSound()} style={styles.sound}><WebSafeIcon name={soundEnabled?'volume-medium':'volume-mute-outline'} size={21} color={soundEnabled?colours.cyan:colours.textMuted}/></Pressable>
            {immersiveAvailable&&!compactLandscape&&width>=360&&fontScale<=1.2?<Pressable accessibilityRole="button" accessibilityLabel="Open immersive map directly" onPress={()=>{setQuiet(true);setImmersive(true);}} style={styles.sound}><WebSafeIcon name="expand-outline" size={21} color={colours.cyan}/></Pressable>:null}
            <Pressable accessibilityRole="button" accessibilityLabel="Record a dream" disabled={vaultLoading} accessibilityState={{disabled:vaultLoading}} onPress={()=>router.push('/dream/new')} style={styles.add}><WebSafeIcon name="add" size={30} color={colours.white}/></Pressable>
          </View>
        </View>
        <View style={[styles.modeTabs,horizontalMap&&styles.landscapeModes]}>{MODES.map(entry=>{const locked=entry.key==='timeline'&&!timelineUnlocked,active=mode===entry.key;return <Pressable key={entry.key} accessibilityRole="button" accessibilityLabel={locked?'Timeline, Pro feature':entry.label} accessibilityState={{selected:active}} onPress={()=>selectMode(entry.key)} style={[styles.modeTab,Platform.OS==='android'&&entry.key==='constellations'&&{flex:1.36},active&&styles.modeActive]}><Text {...(Platform.OS==='android'?{numberOfLines:1}:{})} adjustsFontSizeToFit={Platform.OS==='android'} minimumFontScale={.8} style={[styles.modeText,active&&styles.modeTextActive]}>{locked?'🔒 ':''}{entry.label}</Text></Pressable>;})}</View>
        </View>
        {mode==='timeline'?<View style={styles.contextRow}><Text style={styles.contextText}>From today</Text>{WINDOWS.map(entry=><Pressable key={entry.label} accessibilityRole="button" accessibilityState={{selected:windowDays===entry.value}} onPress={()=>setWindowDays(entry.value)} style={[styles.window,windowDays===entry.value&&styles.windowActive]}><Text style={[styles.windowText,windowDays===entry.value&&styles.windowTextActive]}>{entry.label}</Text></Pressable>)}</View>:null}
        {mode==='constellations'?<>{formation?<View style={{flexDirection:'row',flexWrap:'wrap',gap:6,alignItems:'center',paddingBottom:4}}><Pressable accessibilityRole="button" onPress={()=>{setSelectedDream(null);setFocusedConstellation(null);setSecondaryMembers(false);}} style={styles.formationChip}><Text style={styles.atlasText}>‹ All formations</Text></Pressable>{formation.allIds.length>formation.ids.length?<Pressable accessibilityRole="switch" accessibilityState={{checked:secondaryMembers}} onPress={()=>{setSelectedDream(null);setSecondaryMembers(v=>!v);}} style={[styles.formationChip,secondaryMembers&&styles.modeActive]}><Text style={styles.atlasText}>{secondaryMembers?'Overlaps included':'Include overlaps'}</Text></Pressable>:null}</View>:null}<Pressable accessibilityRole="button" onPress={()=>setControlsExpanded(true)} style={styles.contextButton}><Text style={styles.atlasText}>{formation?formation.label+' · '+sceneDreams.length+' dreams'+(secondaryMembers?' · overlapping':''):'Explore formations · '+(constellation?.groups.length??0)}</Text><WebSafeIcon name="chevron-forward" size={16} color={colours.cyan}/></Pressable>{!formation&&constellation?.groups.length?<ScrollView horizontal showsHorizontalScrollIndicator={false} style={{flexGrow:0}} contentContainerStyle={{gap:6,paddingBottom:2}}>{constellation.groups.map(g=><Pressable key={g.key} accessibilityRole="button" accessibilityLabel={'Focus formation '+g.label} accessibilityState={{selected:focusedConstellation===g.key}} onPress={()=>{setSelectedDream(null);setFocusedConstellation(g.key);setSecondaryMembers(false);}} style={[styles.formationChip,{borderColor:formationColour(g.key)}]}><Text style={styles.atlasText}>{g.label} · {g.ids.length}</Text></Pressable>)}</ScrollView>:null}</>:null}
      </>}
      </View>
      <View testID="map-scene-row" style={styles.sceneRow}>
        <View testID="map-scene" style={styles.scene}>
          {mode==='timeline'&&visibleDreams.length?<RiverOfTime dreams={visibleDreams} selectedId={selectedDreamId} onSelect={selectDream}/>:visibleDreams.length||rendererStatus==='error'?<CinematicDreamMap
        active={sceneActive && !atlasOpen && !studioOpen && !portalId && !controlsExpanded}
        comparisonMode={comparing}
        horizon={horizonActive?horizonDestinations:undefined}
        horizonTop={immersiveActive?Math.max(94,horizonHeaderHeight+insets.top):0}
        horizonBottom={immersiveActive&&!compactLandscape?64+insets.bottom:0}
        cameraCommand={cameraCommand}
        material={displayedMaterial}
        waves={universe.value.waves}
        drift={!comparing&&universe.value.drift}
        constellationGroups={sceneGroups}
        onFocusFormation={key=>{if(!sceneGroups?.some(g=>g.key===key))return;setSelectedDream(null);setFocusedConstellation(old=>old===key?null:key);setSecondaryMembers(false);}}
        focusedConstellation={focusedConstellation}
        dreams={sceneDreams}
        connections={visibleConnections}
        walkTarget={walking?.preview?nextStop?.id??null:null}
        selectedDreamId={selectedDreamId}
        reduceMotion={reduceMotion||comparing}
        quality={mapQuality}
        themeKey={mapTheme}
        onSelectDream={dream=>{setWalk(null);selectDream(dream,immersiveActive||horizonActive);}}
        onClearSelection={() => setSelectedDream(null)}
        onPhenomenonActiveChange={setPhenomenonActive}
        onRendererStatus={updateRendererStatus}
        performanceScope={performanceScope}
        onPerformanceSample={TESTER_TOOLS_ENABLED?recordFrameMetrics:undefined}
      />:null}
          {visibleDreams.length === 0 && rendererStatus !== 'error' ? (
          <ScrollView style={{flex:1}} contentContainerStyle={styles.emptyWrap} showsVerticalScrollIndicator={false}>
            <View style={styles.emptyCard}>
              <Image accessible={false} source={require('../../assets/branding/veil.jpg')} resizeMode="cover" style={styles.emptyArt} />
              <LinearGradient colors={['rgba(8,9,24,.2)', 'rgba(9,10,26,.8)', '#0C0D20']} locations={[0, .43, 1]} style={StyleSheet.absoluteFill} />
              <View style={styles.emptyContent}>
                <View style={styles.sealRing}><Image accessible={false} source={require('../../assets/branding/seal.png')} style={styles.seal} /></View>
                <Text style={styles.emptyTitle}>{vaultLoading?'Checking your dream vault…':dreams.length?(mode==='timeline'?'A quiet stretch of time':'No dreams in this view'):'Light your first orb'}</Text>
                <Text style={styles.emptyBody}>{vaultLoading?'Your saved dreams will appear when the local read completes.':dreams.length
                  ? mode==='timeline'?'Your dreams fall outside this window. Open the full timeline to find them.':'Your recorded dreams are still in the journal. Return to the Universe to explore them.'
                  : 'A face, a colour, a place you almost remember. Save one fragment and it takes its place among the stars.'}</Text>
                {!vaultLoading?<Pressable accessibilityRole="button" style={styles.emptyAction} onPress={() => dreams.length ? mode==='timeline'?setWindowDays(null):selectMode('universe') : router.push('/dream/new')}>
                  <Text style={styles.emptyActionText}>{dreams.length ? mode==='timeline'?'Show all dreams':'Return to Universe' : 'Record first dream'}</Text>
                  <WebSafeIcon name="arrow-forward" size={16} color="#EFEBFF" />
                </Pressable>:null}
              </View>
            </View>
            {!vaultLoading&&!dreams.length?<VaultProtectionCard compact/>:null}
            <Text style={styles.emptyHint}>Your universe grows with every recorded memory.</Text>
          </ScrollView>
        ) : null}
        </View>
        {sidePanel?<ScrollView testID="landscape-control-panel" style={[styles.landscapeRail,{width:compactLandscape&&phenomenonActive&&width>=600?212:sideWidth},wideMap&&{padding:8}]} contentContainerStyle={{paddingBottom:4}} nestedScrollEnabled showsVerticalScrollIndicator>{mapControls}</ScrollView>:null}
      </View>
      {inlineLandscape?<View testID="landscape-inline-controls" style={styles.inlineControls}>{mapControls}</View>:!compactLandscape&&!sidePanel?(immersiveActive?<View testID="immersive-camera-overlay" pointerEvents="box-none" style={[styles.immersiveBottom,{bottom:insets.bottom,left:insets.left,right:insets.right}]}>{mapControls}</View>:mapControls):null}
      <Modal visible={controlsExpanded} transparent animationType="fade" onRequestClose={()=>setControlsExpanded(false)}>
        <View testID="formation-controls-sheet" style={styles.sheetBackdrop}><View style={styles.sheet}><Text style={styles.title}>Formations &amp; controls</Text><ScrollView style={{maxHeight:height*.55}}>
          {formation?<><Pressable accessibilityRole="button" onPress={()=>{setSelectedDream(null);setFocusedConstellation(null);setSecondaryMembers(false);setControlsExpanded(false);}} style={styles.atlasButton}><Text style={styles.atlasText}>All formations</Text></Pressable>{formation.allIds.length>formation.ids.length?<Pressable accessibilityRole="switch" accessibilityState={{checked:secondaryMembers}} onPress={()=>{setSelectedDream(null);setSecondaryMembers(v=>!v);setControlsExpanded(false);}} style={[styles.atlasButton,{marginTop:8}]}><Text style={styles.atlasText}>{secondaryMembers?'Show primary members only':'Include overlapping motif dreams'}</Text></Pressable>:null}<Text style={styles.hintText}>Primary placements remain stable in this view. Overlapping membership uses the same dreams, not copies.</Text></>:null}
          {constellation?.groups.map(g=><Pressable key={g.key} accessibilityRole="button" accessibilityLabel={'Explore '+g.label+' constellation'} accessibilityState={{selected:focusedConstellation===g.key}} onPress={()=>{setSelectedDream(null);setFocusedConstellation(previous=>previous===g.key?null:g.key);setSecondaryMembers(false);setControlsExpanded(false);}} style={[styles.atlasButton,focusedConstellation===g.key&&styles.modeActive,{marginTop:8}]}><Text style={styles.atlasText}>{g.label} · {g.form} · {g.ids.length} primary{g.allIds.length>g.ids.length?' + '+(g.allIds.length-g.ids.length)+' overlapping':''}</Text></Pressable>)}
          {typeof constellationLimit==='number'&&Number.isFinite(constellationLimit)&&dreams.length>visibleDreams.length?<Pressable onPress={()=>{setControlsExpanded(false);router.push('/paywall');}} style={styles.atlasButton}><Text style={styles.atlasText}>Explore Pro formations</Text></Pressable>:null}
          {TESTER_TOOLS_ENABLED?<><Pressable accessibilityRole="button" onPress={()=>{setFrameSnapshot(mode==='timeline'?null:currentFrameSample(lastFrameMetrics.current,performanceScope));setDiagnosticsOpen(v=>!v);}} style={styles.atlasButton}><Text style={styles.atlasText}>Map diagnostics</Text></Pressable>{diagnosticsOpen?<Text style={styles.diagnosticsText}>Renderer: {rendererStatus}{'\n'}Vault nodes: {dreams.length}{'\n'}Rendered nodes: {sceneDreams.length}{'\n'}Vault edges: {connections.length}{'\n'}Rendered edges: {visibleConnections.length}{'\n'}Mode: {mode}{'\n'}Quality: {mapQuality} → Effective quality: {renderProfile.effectiveQuality}{'\n'}Theme: {mapTheme} · Tier: {entitlements.tier}{'\n'}{rendererDetail??'No renderer error'}{'\n\n'}{frameSnapshot?'Last frame sample: '+frameSnapshot.nodes+' dreams · '+frameSnapshot.quality+(frameSnapshot.adaptiveScale!==undefined?' · adaptive scale '+Math.round(frameSnapshot.adaptiveScale*100)+'%':'')+' · '+frameSnapshot.count+' intervals (sustained sample)\n'+frameSnapshot.approxFps+' approx FPS · mean '+frameSnapshot.meanMs+' ms · p95 '+frameSnapshot.p95Ms+' ms · max '+frameSnapshot.maxMs+' ms\nDraw calls: '+frameSnapshot.calls+' · triangles: '+frameSnapshot.triangles+'\nGeometry objects: '+frameSnapshot.geometries+' · textures: '+frameSnapshot.textures+'\nFrame intervals, not GPU execution time. Local diagnostics only.':'No frame sample yet. Explore the map before opening diagnostics.'}</Text>:null}</>:null}
        </ScrollView><Pressable accessibilityRole="button" onPress={()=>setControlsExpanded(false)} style={[styles.atlasButton,{marginTop:12}]}><Text style={styles.atlasText}>Return to map</Text></Pressable></View></View>
      </Modal>
      {studioOpen?<UniverseStudio soundEnabled={soundEnabled} soundPlaying={playbackStatus.playing} onRetrySound={retrySound} soundBusy={soundBusy} onToggleSound={()=>void toggleSound()} previewDreamId={selectedDream?.id??visibleDreams[0]?.id??null} value={universe.value} ready={universe.ready} error={universe.error} theme={mapTheme} allowPremium={premiumThemesUnlocked} onTheme={key=>{void updateSetting('mapTheme',key).catch((error:unknown)=>OracleAlert.alert('Atmosphere not saved',error instanceof Error?error.message:'Unable to save theme.'));}} onUpdate={universe.update} onCompareMaterials={mode!=='timeline'&&sceneDreams.length>0&&rendererStatus==='ready'?()=>{setMaterialPreview(universe.value.material);setStudioOpen(false);}:undefined} onClose={()=>setStudioOpen(false)}/>:null}
      {portalId&&sceneActive&&selectedDream?.id===portalId?<DreamPortal id={portalId} title={selectedDream.title} reduceMotion={reduceMotion} onCancel={()=>setPortalId(null)} onEnter={()=>{setPortalId(null);router.push(`/dream/${portalId}`);}}/>:null}
      {atlasOpen ? <DreamAtlasPicker onRestartJourney={()=>{setTrail(emptyDreamTrail());setVisited([]);rediscoveryHistory.current=[];setSelectedDream(null);}} onRediscover={pool=>{rediscoverWithin(pool);setAtlasOpen(false);}} visitedIds={visited} initialLens={atlasConnected?'linked':'all'} initialQuery={atlasSignatureQuery} initialGallery={Boolean(atlasSignatureQuery)} dreams={sceneDreams} connections={visibleConnections} selectedId={selectedDream?.id ?? null} onClose={() => setAtlasOpen(false)} onSelect={dream => { selectDream(dream); setAtlasOpen(false); }} /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  landscapeHeaderRow:{flexDirection:'row',alignItems:'center',gap:12},landscapeHeader:{flex:1,minWidth:0,paddingBottom:2},landscapeModes:{flex:1,minWidth:0},landscapeFooter:{gap:4},landscapeDock:{flexWrap:'wrap',minWidth:0},landscapeRail:{flexGrow:0,flexShrink:0,minHeight:0,backgroundColor:'#0D1021',borderLeftWidth:1,borderLeftColor:colours.border},landscapeTitle:{fontSize:18,lineHeight:22},quietLandscapeHeader:{flexWrap:'wrap',alignItems:'center'},quietLandscapeCamera:{flexShrink:1,paddingHorizontal:0,paddingVertical:0},boundedCameraDock:{flexWrap:'wrap',maxWidth:'100%',flexShrink:1,minWidth:0},
  inlineControls:{flexDirection:'row',alignItems:'center',flexShrink:0,backgroundColor:'#0D1021',gap:2},inlineCamera:{paddingVertical:0,paddingHorizontal:4},inlineFooter:{flex:1,minWidth:0,paddingVertical:0,paddingHorizontal:2},inlineDock:{flexWrap:'nowrap',gap:2},immersiveHeader:{position:'absolute',zIndex:10,elevation:10,backgroundColor:'transparent',paddingHorizontal:8,paddingTop:2,paddingBottom:0},immersiveBottom:{position:'absolute',zIndex:10,elevation:10,alignItems:'center',paddingBottom:2},clearCamera:{backgroundColor:'transparent',paddingVertical:0},
  root: { flex: 1, backgroundColor: colours.void },
  topPanel:{flexShrink:0,paddingHorizontal:8,paddingTop:2,paddingBottom:2,backgroundColor:'#0D1021'},modeTabs:{flexDirection:'row',gap:4},modeTab:{flex:1,minHeight:44,justifyContent:'center',alignItems:'center',borderRadius:12,borderWidth:1,borderColor:colours.border,paddingHorizontal:3},contextRow:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:4,marginTop:4},contextText:{...typography.caption,color:colours.textMuted,flex:1},contextButton:{minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:8},sceneRow:{flex:1,flexBasis:0,minHeight:0,flexDirection:'row',backgroundColor:'#080B18'},scene:{flex:1,minHeight:0,minWidth:0,position:'relative',overflow:'hidden'},cameraStrip:{flexShrink:0,maxWidth:'100%',minWidth:0,flexDirection:'row',flexWrap:'wrap',justifyContent:'center',alignItems:'center',gap:5,paddingHorizontal:6,paddingVertical:3,backgroundColor:'#0D1021'},cameraHint:{...typography.caption,color:colours.textMuted,flex:1,minWidth:80},cameraDock:{flexDirection:'row',justifyContent:'center',alignItems:'center',gap:4},compactDock:{flexWrap:'nowrap'},formationChip:{minHeight:44,borderRadius:12,borderWidth:1,paddingHorizontal:10,justifyContent:'center',backgroundColor:'#101729'},bottomPanel:{flexShrink:0,backgroundColor:'#0D1021',paddingHorizontal:4,paddingTop:0,paddingBottom:0},dock:{flexDirection:'row',flexWrap:'wrap',gap:3,justifyContent:'center'},dockButton:{flexGrow:1,flexBasis:60,minHeight:44,alignItems:'center',justifyContent:'center',gap:2,paddingHorizontal:2},dockText:{...typography.caption,fontSize:11,color:colours.text,textAlign:'center'},sheetBackdrop:{flex:1,justifyContent:'flex-end',backgroundColor:'#0009'},sheet:{backgroundColor:'#15182A',padding:18,borderTopLeftRadius:22,borderTopRightRadius:22},
  comparePanel:{padding:10,gap:4,backgroundColor:'#111327',borderTopWidth:1,borderColor:colours.border},compareRow:{flexDirection:'row',flexWrap:'wrap',gap:4},compareButton:{minHeight:44,flexGrow:1,alignItems:'center',justifyContent:'center',paddingHorizontal:8,borderWidth:1,borderColor:colours.borderStrong,borderRadius:10},
  quietHeader:{alignSelf:'flex-start',margin:18},cameraRail:{position:'absolute',right:12,gap:6},cameraButton:{width:44,height:44,borderRadius:22,borderWidth:1,borderColor:colours.borderStrong,backgroundColor:'#0B1025D9',alignItems:'center',justifyContent:'center'},cameraGlyph:{color:colours.text,fontSize:23,lineHeight:28},
  headerShade: { position: 'absolute', top: 0, left: 0, right: 0, height: 210 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 2, paddingTop: 0, paddingBottom: 2 },
  headerCopy: { flex: 1, minWidth: 0, paddingRight: 8, paddingTop: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { ...typography.h1, fontSize: 22, lineHeight: 26, color: colours.text, textShadowColor: '#000', textShadowRadius: 18 },
  subtitle: { ...typography.caption, color: colours.textMuted, marginTop: 1, lineHeight: 16 },
  sound: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(8,8,22,0.78)', borderWidth: 1, borderColor: colours.border },
  add: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#513082', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', ...shadows.glow },
  diagnostics: { position: 'absolute', top: 154, right: 18, zIndex: 20, width: 250, padding: 12, borderRadius: radius.md, backgroundColor: 'rgba(4,4,14,0.94)', borderWidth: 1, borderColor: colours.borderStrong },
  diagnosticsTitle: { ...typography.bodyStrong, color: colours.cyan, marginBottom: 5 },
  diagnosticsText: { ...typography.caption, color: colours.textMuted, lineHeight: 17 },
  diagnosticsError: { ...typography.caption, color: colours.amber, marginTop: 5, lineHeight: 16 },
  atlasRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, paddingHorizontal: 18, marginVertical: 7 },
  atlasButton: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: 'rgba(8,9,24,.86)', borderWidth: 1, borderColor: colours.borderStrong },
  atlasText: { ...typography.caption, color: colours.text,flexShrink:1 },
  modeScroller: { flexGrow: 0, flexShrink: 0 },
  modeRow: { paddingHorizontal: 18, gap: 7, alignItems: 'center' },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: 'rgba(5,5,15,0.76)', borderWidth: 1, borderColor: colours.border },
  modeActive: { backgroundColor: '#302248', borderColor: '#8B72AA' },
  modeText: { ...typography.caption, color: colours.textMuted,textAlign:'center' },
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
  focusCard: { minHeight: 80, borderRadius: radius.xl, backgroundColor: 'rgba(8,7,22,0.95)', borderWidth: 1, borderColor: colours.borderStrong, flexDirection: 'row', alignItems: 'center', padding: 12, gap: 8, ...shadows.glow },
  phoneStrip:{flexDirection:'row',alignItems:'center',gap:4,paddingHorizontal:4,paddingVertical:3,borderTopWidth:1,borderColor:colours.border,backgroundColor:'#101323'},
  phonePortal:{flex:1,minWidth:0,minHeight:44,flexDirection:'row',alignItems:'center',gap:7,paddingLeft:4},
  phoneDetails:{flexDirection:'column',alignItems:'stretch',padding:8},
  compactEncounterFocus:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:4,paddingHorizontal:8,paddingVertical:3,borderTopWidth:1,borderColor:colours.border,backgroundColor:'#101323'},
  compactEncounterTitle:{flexGrow:1,flexBasis:114,minWidth:0,minHeight:44,justifyContent:'center'},
  compactEncounterName:{fontSize:14,fontWeight:'700',color:colours.text},
  compactEncounterButton:{minHeight:44,minWidth:44,paddingHorizontal:7,justifyContent:'center',alignItems:'center',borderRadius:10,borderWidth:1,borderColor:colours.border},
  focusMain: { flex: 1, minWidth: 0 },
  focusMetaRow: { flexDirection: 'row', flexWrap:'wrap', alignItems: 'center', gap: 5 },
  focusMood: { ...typography.overline, fontSize: 10 },
  focusMeta: { ...typography.caption, color: colours.textFaint, fontSize: 10, flexShrink: 1 },
  focusTitle: { ...typography.h3, color: colours.text, marginTop: 4 },
  focusSummary: { ...typography.caption, color: colours.textMuted, marginTop: 4, lineHeight: 17 },
  focusActions: { alignSelf: 'stretch', justifyContent: 'space-between', alignItems: 'center' },
  travel:{flexDirection:'row',alignItems:'center',gap:4,flexBasis:226,flexGrow:1,maxWidth:361},
  horizonEntry:{alignSelf:'flex-start',marginTop:5,borderColor:'#6BCECF70',backgroundColor:'#102B39'},horizonCurrent:{flexGrow:1,flexBasis:130,maxWidth:265,minWidth:130,minHeight:44,paddingHorizontal:10,borderRadius:12,borderWidth:1,borderColor:'#6BCECF70',backgroundColor:'#091A2BED',flexDirection:'row',alignItems:'center',gap:8},horizonTitleCopy:{flex:1,minWidth:0},horizonTitle:{fontSize:13,color:'#EAF2F4',fontWeight:'600'},horizonSubtitle:{fontSize:10,color:'#7CD8D7'},horizonArrow:{fontSize:20,color:'#7CD8D7'},
  linkChip:{minHeight:44,justifyContent:'center',paddingHorizontal:8,borderRadius:9,borderWidth:1,borderColor:colours.border,backgroundColor:'#191A2C'},
  linkText:{...typography.caption,fontSize:11,color:colours.cyan},
  focusClose: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.04)' },
  focusEnter: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colours.violet },
  hint: { position: 'absolute', left: 20, right: 20, bottom: 101, flexDirection: 'row', justifyContent: 'center', gap: 7, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: 'rgba(4,4,12,0.74)' },
  hintText: { ...typography.caption, color: colours.textMuted,textAlign:'center',paddingVertical:4 },
});
