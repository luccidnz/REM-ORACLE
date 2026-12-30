import {useCurrentReplay} from './useCurrentReplay';
import {skyProjection} from './nebulaShaders';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable,StyleSheet, Text,View,useWindowDimensions } from 'react-native';
import { Canvas,useFrame,useThree } from '@react-three/fiber';
import {bindFrameProbe} from './FrameProbe';
import {ASTRAL_FORM_REVISION} from '@/core/map/astralGeometry';
import {bindFormationLabelProbe} from './FormationLabelProbe';
import {bindHorizonProbe,HorizonOverlay} from './HorizonOverlay';
import type {HorizonRoute,PlacedRoute} from '@/core/map/horizonNavigation';
import {formationColour,type PlacedLabel} from '@/core/map/formationLabels';
import type {FrameMetrics} from '@/core/map/frameMetrics';
import {adaptiveBatchQuality,adaptResolution,initialResolution,scaledDpr} from '@/core/map/adaptiveResolution';
import { FogExp2,type Mesh,type Points,type ShaderMaterial } from 'three';
import type { DreamConnection, DreamRecord } from '@/core/models';
import { CameraRig } from './CameraRig';
import { DreamConnections } from './DreamConnections';
import { DreamMapErrorBoundary } from './DreamMapErrorBoundary';
import { DreamOrb } from './DreamOrb';
import {bindDenseSculptures} from './DenseSculptures';
import {denseUniversePlan} from '@/core/map/denseUniverse';
import { NebulaDome } from './NebulaDome';
import { StarField } from './StarField';
import {bindDreamWakeField} from './DreamWakeField';
import type { MapCameraControl } from './types';
import { MAP_THEMES, type MapThemeKey } from './theme';
import { mapRenderProfile } from '@/core/map/renderPolicy';
import { composeUniverse,fitDreamBounds,overviewSculpturePadding,zoomDistance,resizeCameraDistance,orbitYaw,type CameraCommand } from '@/core/map/mapExploration';
import { directResonance } from '@/core/map/livingUniverse';
import {batteryOrbFragment,batteryBatchOrbFragment} from './astralMaterials';
import { MATERIALS,type UniverseMaterial } from '@/core/map/universePreferences';
import { ConstellationThreads } from './ConstellationThreads';
import {bindPhenomenonField} from './PhenomenonField';
import {currentView,derivePhenomena,evidenceStep,phenomenonStep,phenomenonColours,passageSurvey} from '@/core/map/phenomena';

const FrameProbe=bindFrameProbe(useFrame);
const DenseSculptures=bindDenseSculptures(useFrame);
const DreamWakeField=bindDreamWakeField(useFrame);
const FormationLabelProbe=bindFormationLabelProbe(useFrame);
const HorizonProbe=bindHorizonProbe(useFrame);
const PhenomenonField=bindPhenomenonField(useFrame);
// Observe mounted shader values, not preferences. This is a local debugging
// marker, not a GPU timing measurement or an upload of dream data.
function MaterialFrameProbe({material,scope,active}:{material:UniverseMaterial;scope:string;active:boolean}){
 const observed=useRef('');
 const gl=useThree(state=>state.gl);
 // Retained navigation routes may keep their canvas in the DOM. Explicitly
 // distinguish the foreground renderer and clear the marker on suspension.
 useEffect(()=>{if(active)gl.domElement.setAttribute('data-rem-oracle-active','true');else gl.domElement.removeAttribute('data-rem-oracle-active');return()=>gl.domElement.removeAttribute('data-rem-oracle-active');},[gl,active]);
 useEffect(()=>{observed.current='';},[material,scope]);
 useFrame(({gl,scene})=>{
  if(!active)return;
  const expected=MATERIALS.indexOf(material),key=material+':'+scope;
  if(observed.current===key)return;
  const values:number[]=[];
  let phenomenonGates=0,phenomenonBeacons=0,passageTargets=0,phenomenonPassages=0,compact=0,full=0,pulseBatches=0,pulseCount=0,formationBatches=0,formationCount=0,starBatches=0,starCount=0,spatialStars=0,depthGain=0,ribbonBatches=0,ribbonCount=0,ribbonAnimated=0,wakeBatches=0,wakeCount=0,skyLens=0,starLens=0,ribbonHeight=0,liminalSky=0,liminalBodies=0,relicBodies=0;
  scene.traverse(object=>{
   if(object.name.startsWith('phenomenon-'))phenomenonGates++;
   if(object.name==='dream-beacon')phenomenonBeacons++;
   if(object.name==='passage-touch')passageTargets++;
   if(object.name==='dream-passage')phenomenonPassages++;
   const points=object as Points;
   if(points.isPoints&&points.name==='celestial-star-field'){
    if((points.material as ShaderMaterial).vertexShader?.includes(skyProjection.trim()))starLens++;
    starBatches++;starCount+=points.geometry.getAttribute('position').count;
    const layer=points.geometry.getAttribute('starLayer');
    if(layer)for(let i=0;i<layer.count;i++)if(layer.getX(i)>.5)spatialStars++;
    depthGain=Number((points.material as ShaderMaterial).uniforms?.uDepthGain?.value)||0;
   }
   if(points.isPoints&&points.name==='dream-wake-field'){wakeBatches++;wakeCount+=points.geometry.getAttribute('position').count;}
   if(points.isPoints&&points.geometry.getAttribute('pulseRadius')){pulseBatches++;pulseCount+=points.geometry.getAttribute('pulseRadius').count;}
   const mesh=object as Mesh;if(!mesh.isMesh)return;
   if(mesh.geometry.getAttribute('ribbonMeta')){ribbonHeight=Number((mesh.material as ShaderMaterial).uniforms?.uHeight?.value)||0;ribbonBatches++;ribbonCount+=Number(mesh.geometry.userData.ribbonCount)||0;ribbonAnimated+=Number((mesh.material as ShaderMaterial).uniforms?.uAnimate?.value)||0;}
   if(mesh.geometry.getAttribute('fieldStrength')){formationBatches++;formationCount+=Number(mesh.geometry.userData.formationCount)||0;}
   for(const item of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
    const candidate=item as ShaderMaterial;
    if(!candidate?.isShaderMaterial)continue;
    if(candidate.uniforms?.uRealm&&candidate.vertexShader.includes(skyProjection.trim()))skyLens++;
    if(candidate.uniforms?.uRealm?.value===0&&candidate.fragmentShader.includes('vec3 liminalVeil('))liminalSky++;
    if(!candidate.uniforms?.uFinish)continue;
    if(candidate.uniforms.uFinish.value===0&&candidate.fragmentShader.includes('Liminal collection:'))liminalBodies++;
    values.push(Number(candidate.uniforms.uFinish.value));
    if(mesh.geometry.userData.astralFormRevision===ASTRAL_FORM_REVISION)relicBodies++;
    if(candidate.fragmentShader===batteryOrbFragment||candidate.fragmentShader===batteryBatchOrbFragment)compact++;else full++;
   }
  });
  gl.domElement.setAttribute('data-rem-oracle-finish-observed',JSON.stringify({phenomenonGates,phenomenonBeacons,phenomenonPassages,passageTargets,skyLens,starLens,ribbonHeight,expected,count:values.length,values:[...new Set(values)],compact,full,pulseBatches,pulseCount,formationBatches,formationCount,starBatches,starCount,spatialStars,depthGain,ribbonBatches,ribbonCount,ribbonAnimated,wakeBatches,wakeCount,liminalSky,liminalBodies,relicBodies}));
  if(values.length&&values.every(v=>v===expected)){gl.domElement.setAttribute('data-rem-oracle-finish',material);observed.current=key;}
  else gl.domElement.removeAttribute('data-rem-oracle-finish');
 });
 return null;
}
// Tester-only local evidence: no dream IDs, positions, narratives or network calls.
function CameraContinuityProbe({control,fit,width,height,sequence,active}:{control:{current:MapCameraControl};fit:number;width:number;height:number;sequence:{current:number};active:boolean}){
 const last=useRef(0);
 const gl=useThree(state=>state.gl);
 useEffect(()=>()=>gl.domElement.removeAttribute('data-rem-oracle-camera'),[gl]);
 useFrame(({gl,camera})=>{
  if(!active)return;
  const now=performance.now();if(now-last.current<200)return;last.current=now;
  const c=control.current;
  const actual=Math.hypot(camera.position.x-c.target[0],camera.position.y-c.target[1],camera.position.z-c.target[2]);
  gl.domElement.setAttribute('data-rem-oracle-camera',JSON.stringify({width,height,sequence:sequence.current,fit,distance:c.distance,ratio:c.distance/fit,actual,lens:camera.zoom}));
 });
 return null;
}
export type DreamMapRendererStatus = 'waiting' | 'ready' | 'error';

interface Props {
  active: boolean;
  comparisonMode?:boolean;
  horizon?:readonly HorizonRoute[]|undefined;
  horizonTop?:number;
  horizonBottom?:number;
  cameraCommand?:CameraCommand|null;
  material?: UniverseMaterial;
  waves?: boolean;
  drift?: boolean;
  constellationGroups?: {key:string;label:string;ids:string[]}[] | undefined;
  focusedConstellation?: string|null;
  dreams: DreamRecord[];
  connections: DreamConnection[];
  selectedDreamId: string | null;
  reduceMotion: boolean;
  quality: 'auto' | 'high' | 'balanced' | 'battery';
  themeKey: MapThemeKey;
  onSelectDream: (dream: DreamRecord) => void;
  onClearSelection?: () => void;
  onPhenomenonActiveChange?:(active:boolean)=>void;
  onFocusFormation?:(key:string)=>void;
  onPerformanceSample?:((m:FrameMetrics)=>void)|undefined;
  performanceScope?:string;
  onRendererStatus?: (status: DreamMapRendererStatus, detail?: string) => void;
}

export function CinematicDreamMap({ active,comparisonMode=false, horizon:sourceRoutes,horizonTop=0,horizonBottom=0, dreams:sourceDreams, connections, selectedDreamId, reduceMotion, quality, themeKey, onSelectDream, onClearSelection,onPhenomenonActiveChange,onFocusFormation, onRendererStatus,onPerformanceSample,performanceScope='', material='original', waves=true, drift=true, constellationGroups,focusedConstellation=null,cameraCommand=null }: Props) {
  const window=useWindowDimensions();
  const [sceneSize,setSceneSize]=useState({width:window.width,height:window.height});
  const {width,height}=sceneSize;
  const dreams=useMemo(()=>constellationGroups?.length?sourceDreams:composeUniverse(sourceDreams,width,height),[sourceDreams,width,height,constellationGroups]);
  const horizon=useMemo(()=>sourceRoutes?.map(route=>{
    const found=dreams.find(d=>d.id===route.id);
    return found?{...route,position:found.position}:route;
  }),[sourceRoutes,dreams]);
  const [labels,setLabels]=useState<PlacedLabel[]>([]);
  const [horizonSnapshot,setHorizonSnapshot]=useState<{scope:string;routes:PlacedRoute[]}|null>(null);
  const horizonScope=JSON.stringify([selectedDreamId,width,height,horizonTop,horizonBottom,horizon?.map(r=>[r.id,r.reason,r.title,r.position])??[]]);
  const showHorizon=Boolean(active&&horizon?.length&&selectedDreamId&&!comparisonMode);
  const acceptHorizon=useCallback((routes:PlacedRoute[])=>setHorizonSnapshot({scope:horizonScope,routes}),[horizonScope]);

  const phenomena=useMemo(()=>derivePhenomena(dreams),[dreams]);
  const [phenomenonKey,setPhenomenonKey]=useState<string|null>(null);
  const encounter=phenomena.find(p=>p.key===phenomenonKey);
  const historyView=useMemo(()=>currentView(encounter,selectedDreamId),[encounter,selectedDreamId]);
  const phenomenon=historyView?.event??encounter;
  const showPhenomena=active&&!comparisonMode&&!showHorizon;
  const encounterOpen=Boolean(showPhenomena&&phenomenon);
  const [surveyKey,setSurveyKey]=useState<string|null>(null);
  const survey=useMemo(()=>encounterOpen&&phenomenon?passageSurvey(phenomenon,dreams):null,[encounterOpen,phenomenon,dreams]);
  const routeFrame=useMemo(()=>survey&&surveyKey===phenomenon?.key&&selectedDreamId&&phenomenon?.ids.includes(selectedDreamId)
    ?{...fitDreamBounds(survey.points,width,height,1.65),yaw:survey.yaw}:null,
    [survey,surveyKey,phenomenon,selectedDreamId,width,height]);
  useEffect(()=>{if(!routeFrame&&surveyKey)setSurveyKey(null);},[routeFrame,surveyKey]);
  useEffect(()=>{onPhenomenonActiveChange?.(encounterOpen);return()=>onPhenomenonActiveChange?.(false);},[encounterOpen,onPhenomenonActiveChange]);
  useEffect(()=>{if(!showPhenomena||!phenomenon)setPhenomenonKey(null);},[showPhenomena,phenomenon]);
  const showLabels=Boolean(constellationGroups?.length&&!selectedDreamId&&window.fontScale<=1.2);
  useEffect(()=>{if(!showLabels)setLabels([]);},[showLabels]);
  const focusedDistance=fitDreamBounds([{position:{x:0,y:0,z:0}}],width,height,Math.max(1.65,overviewSculpturePadding(dreams.length))).distance;
  const theme = MAP_THEMES[themeKey];
  const resonance=useMemo(()=>waves?directResonance(connections,selectedDreamId):new Map<string,number>(),[connections,selectedDreamId,waves]);
  const control = useRef<MapCameraControl>({ yaw: 0.25, pitch: 0.12, distance: 12, target: [0, 0, 0], autoDrift: true });
  const handledCommand=useRef(0);
  const pinchDistance = useRef<number | null>(null);
  const lastGesture = useRef({ dx: 0, dy: 0 });
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [rendererRetry, setRendererRetry] = useState(0);
  const renderProfile = useMemo(() => mapRenderProfile(quality, dreams.length), [quality, dreams.length]);
  const sculpturePlan=useMemo(()=>denseUniversePlan(dreams,selectedDreamId,renderProfile.effectiveQuality,resonance),[dreams,selectedDreamId,renderProfile.effectiveQuality,resonance]);
  const rendererKey = `${themeKey}:${renderProfile.effectiveQuality}:${rendererRetry}`;
  const resolution=useRef(initialResolution());
  const [appliedScale,setAppliedScale]=useState(1);
  const batchQuality=adaptiveBatchQuality(renderProfile.effectiveQuality,quality,appliedScale,comparisonMode);
  const moveInCurrent=(id:string|undefined)=>{
    if(!id)return;
    const target=dreams.find(d=>d.id===id);
    if(target)onSelectDream(target);
  };
  const compactDock=width < 560*Math.max(1,window.fontScale);
  const stops=encounter?.history?.stops;
  const stopIndex=historyView&&routeFrame&&stops?stops.findIndex(stop=>stop.id===selectedDreamId):-1;
  const canReplay=Boolean(historyView&&routeFrame&&!reduceMotion&&batchQuality!=='battery');
  const {live:replay,start:startReplay,stop:stopReplay}=useCurrentReplay(phenomenon,selectedDreamId,canReplay,moveInCurrent);
  useEffect(()=>{resolution.current=initialResolution();setAppliedScale(1);},[quality,rendererKey]);
  useEffect(()=>{resolution.current={...resolution.current,slow:0,fast:0};},[active,performanceScope]);
  const handleFrameSample=useCallback((sample:FrameMetrics)=>{
    if(typeof document!=='undefined'&&document.hidden)return;
    onPerformanceSample?.({...sample,adaptiveScale:quality==='auto'?appliedScale:1});
    if(quality==='auto'&&active&&!comparisonMode){const next=adaptResolution(resolution.current,sample.approxFps);resolution.current=next;if(next.scale!==appliedScale)setAppliedScale(next.scale);}
  },[quality,active,onPerformanceSample,appliedScale,comparisonMode]);
  const dprScale=quality==='auto'?appliedScale:1;

  const clearAutoResume = useCallback(() => {
    if (resumeTimer.current) {
      clearTimeout(resumeTimer.current);
      resumeTimer.current = null;
    }
  }, []);

  const scheduleAutoResume = useCallback((delay = 2200) => {
    clearAutoResume();
    resumeTimer.current = setTimeout(() => {
      resumeTimer.current = null;
      if (active && !selectedDreamId && !focusedConstellation) control.current.autoDrift = drift && !reduceMotion;
    }, delay);
  }, [clearAutoResume, selectedDreamId,drift,reduceMotion,focusedConstellation,active]);

  useEffect(() => () => clearAutoResume(), [clearAutoResume]);
  // Old timer closures must not restore drift after preferences, focus or activity change.
  useEffect(()=>{clearAutoResume();if(!active)control.current.autoDrift=false;},[active,drift,reduceMotion,selectedDreamId,focusedConstellation,clearAutoResume]);

  useEffect(() => {
    onRendererStatus?.('waiting');
  }, [onRendererStatus, rendererKey]);

  const overview=useMemo(()=>fitDreamBounds(dreams,width,height,overviewSculpturePadding(dreams.length)),[dreams,width,height]);
  const sceneKey=sourceDreams.map(d=>d.id+':'+d.position.x+':'+d.position.y+':'+d.position.z).join('|');
  const lastFrame=useRef('');
  const lastFit=useRef<{identity:string;distance:number}|null>(null);
  const lastFormation=useRef<string|null>(null);
  const groupFrame=useMemo(()=>{const g=constellationGroups?.find(x=>x.key===focusedConstellation);return g?fitDreamBounds(dreams.filter(d=>g.ids.includes(d.id)),width,height,overviewSculpturePadding(dreams.length)):null;},[dreams,constellationGroups,focusedConstellation,width,height]);
  const resetView = useCallback(() => {
    clearAutoResume();
    control.current.target = overview.target;
    control.current.distance = overview.distance;
    control.current.autoDrift = active && drift && !reduceMotion && !focusedConstellation && !selectedDreamId;
  }, [clearAutoResume,overview,drift,reduceMotion,active,focusedConstellation,selectedDreamId]);

  useEffect(() => {
    const identity=JSON.stringify([sceneKey,selectedDreamId,focusedConstellation,routeFrame?surveyKey:null]);
    const key=identity+';'+width+';'+height;
    if(lastFrame.current===key)return;
    lastFrame.current=key;
    if(routeFrame){
      clearAutoResume();
      control.current.autoDrift=false;
      control.current.target=routeFrame.target;
      control.current.distance=routeFrame.distance;
      control.current.yaw=routeFrame.yaw;
      control.current.pitch=.12;
      lastFit.current=null;
      return;
    }
    const fit=selectedDreamId?focusedDistance:(groupFrame??overview).distance;
    const previous=lastFit.current;
    lastFit.current={identity,distance:fit};
    if(previous?.identity===identity){
      const focus=selectedDreamId?dreams.find(d=>d.id===selectedDreamId):undefined;
      control.current.target=focus?[focus.position.x,focus.position.y,focus.position.z]:(groupFrame??overview).target;
      control.current.distance=resizeCameraDistance(control.current.distance,previous.distance,fit,Math.max(48,overview.distance*1.15));
      return;
    }
    if(lastFormation.current!==focusedConstellation){lastFormation.current=focusedConstellation;if(focusedConstellation){control.current.yaw=.25;control.current.pitch=.12;}}
    if (!selectedDreamId) {
      if(groupFrame){clearAutoResume();control.current.target=groupFrame.target;control.current.distance=groupFrame.distance;control.current.autoDrift=false;}
      else resetView();
      return;
    }
    const selected = dreams.find((dream) => dream.id === selectedDreamId);
    if (!selected) return;
    clearAutoResume();
    control.current.autoDrift = false;
    control.current.target = [selected.position.x, selected.position.y, selected.position.z];
    control.current.distance = focusedDistance;
  }, [clearAutoResume, dreams, resetView, selectedDreamId,groupFrame,focusedDistance,sceneKey,width,height,focusedConstellation,overview,routeFrame,surveyKey]);
  useEffect(()=>{control.current.autoDrift=active&&drift&&!reduceMotion&&!selectedDreamId&&!focusedConstellation;},[active,drift,reduceMotion,selectedDreamId,focusedConstellation]);

  useEffect(()=>{
    if(!cameraCommand||cameraCommand.sequence<=handledCommand.current)return;
    stopReplay();handledCommand.current=cameraCommand.sequence;clearAutoResume();
    if(cameraCommand.kind==='reset'){control.current.yaw=.25;control.current.pitch=.12;resetView();return;}
    if(cameraCommand.kind==='left'||cameraCommand.kind==='right')control.current.yaw=orbitYaw(control.current.yaw,cameraCommand.kind);
    else control.current.distance=zoomDistance(control.current.distance,cameraCommand.kind,Math.max(48,overview.distance*1.15));
    control.current.autoDrift=false;scheduleAutoResume();
  },[cameraCommand,clearAutoResume,resetView,scheduleAutoResume,overview.distance]);

  const panResponder = useMemo(
    () => PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, state) => Math.abs(state.dx) + Math.abs(state.dy) > 4,
      onPanResponderGrant: (event) => {
        stopReplay();
        clearAutoResume();
        control.current.autoDrift = false;
        lastGesture.current = { dx: 0, dy: 0 };
        if (event.nativeEvent.touches.length >= 2) {
          const [a, b] = event.nativeEvent.touches;
          if (a && b) pinchDistance.current = Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
        }
      },
      onPanResponderMove: (event, state) => {
        const touches = event.nativeEvent.touches;
        if (touches.length >= 2) {
          const [a, b] = touches;
          if (!a || !b) return;
          const distance = Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
          if (pinchDistance.current) {
            const ratio = pinchDistance.current / Math.max(1, distance);
            control.current.distance = Math.max(2.4, Math.min(Math.max(48,overview.distance*1.15), control.current.distance * ratio));
          }
          pinchDistance.current = distance;
          return;
        }
        if(pinchDistance.current!==null){pinchDistance.current=null;lastGesture.current={dx:state.dx,dy:state.dy};return;}
        const deltaX = state.dx - lastGesture.current.dx;
        const deltaY = state.dy - lastGesture.current.dy;
        lastGesture.current = { dx: state.dx, dy: state.dy };
        control.current.yaw -= deltaX * 0.006;
        control.current.pitch = Math.max(-1.05, Math.min(1.05, control.current.pitch + deltaY * 0.005));
      },
      onPanResponderRelease: () => {
        pinchDistance.current = null;
        lastGesture.current = { dx: 0, dy: 0 };
        scheduleAutoResume();
      },
      onPanResponderTerminate: () => {
        pinchDistance.current = null;
        lastGesture.current = { dx: 0, dy: 0 };
        scheduleAutoResume(650);
      },
    }),
    [clearAutoResume, scheduleAutoResume,overview.distance,stopReplay],
  );

  const focusDream = (dream: DreamRecord) => {
    stopReplay();setSurveyKey(null);
    clearAutoResume();
    control.current.autoDrift = false;
    control.current.target = [dream.position.x, dream.position.y, dream.position.z];
    control.current.distance = focusedDistance;
    onSelectDream(dream);
  };

  const travelPhenomenon=(id:string)=>{
    const target=dreams.find(d=>d.id===id);if(target)focusDream(target);
  };
  const discoverPhenomenon=(key:string)=>{
    const next=phenomena.find(p=>p.key===key);
    if(next){setPhenomenonKey(next.key);const id=next.ids.at(-1);if(id)travelPhenomenon(id);}
  };
  const nextPhenomenon=()=>{
    const next=phenomenonStep(phenomena,phenomenonKey);
    if(next)discoverPhenomenon(next.key);
  };
  const retryRenderer = () => {
    onRendererStatus?.('waiting');
    setRendererRetry((value) => value + 1);
  };

  return (
    <View style={styles.fill}>
    <View testID="map-render-surface" onLayout={e=>{const {width:w,height:h}=e.nativeEvent.layout;if(w>0&&h>0)setSceneSize(old=>old.width===w&&old.height===h?old:{width:w,height:h});}} style={[styles.fill, { backgroundColor: theme.background }]} {...panResponder.panHandlers}>
      <DreamMapErrorBoundary
        resetKey={rendererKey}
        onError={(error) => {setLabels([]);onRendererStatus?.('error', error.message);}}
        onRetry={retryRenderer}
      >
        <Canvas
          frameloop={active ? 'always' : 'never'}
          key={rendererKey}
          style={styles.fill}
          dpr={renderProfile.dprMin===renderProfile.dprMax?scaledDpr(renderProfile.dprMin,dprScale):[scaledDpr(renderProfile.dprMin,dprScale),scaledDpr(renderProfile.dprMax,dprScale)]}
          camera={{ fov: 54, near: 0.08, far: 260, position: [0, 1, 12] }}
          gl={{ antialias: renderProfile.antialias, alpha: false, powerPreference: renderProfile.effectiveQuality === 'battery' ? 'low-power' : 'high-performance' }}
          onPointerMissed={() => {
            stopReplay();
            // Deselecting may reframe via the selection effect. An empty tap
            // alone must not override a deliberately positioned camera.
            if(selectedDreamId)onClearSelection?.();
          }}
          onCreated={({ scene,gl }) => {
            gl.domElement.setAttribute('data-rem-oracle-renderer','universe');
            scene.fog = new FogExp2(theme.background, 0.028);
            onRendererStatus?.('ready');
          }}
        >
          <ambientLight intensity={0.34} />
          <directionalLight position={[6, 10, 8]} intensity={1.1} color={theme.keyLight} />
          <pointLight position={[-8, -4, 5]} intensity={2.2} distance={22} color={theme.fillLight} />
          <NebulaDome reduceMotion={reduceMotion} theme={theme} nebulaOctaves={renderProfile.nebulaOctaves} widthSegments={renderProfile.nebulaWidthSegments} heightSegments={renderProfile.nebulaHeightSegments} />
          <StarField count={renderProfile.starCount} reduceMotion={reduceMotion} colour={theme.stars} anchor={overview.target} depthGain={batchQuality==='battery'?0:selectedDreamId ? .40 : 1} />
          {batchQuality!=='battery'&&dreams.length<=24&&!selectedDreamId&&!focusedConstellation&&!constellationGroups?.length?<DreamWakeField dreams={dreams} quality={batchQuality} focused={false} reduceMotion={reduceMotion||!drift}/>:null}
          <DreamConnections dreams={dreams} connections={connections} reduceMotion={reduceMotion} colour={theme.connections} maxAnimatedPulses={renderProfile.maxAnimatedPulses} selectedId={selectedDreamId} waves={waves} quality={batchQuality} />
          {constellationGroups?.length?<ConstellationThreads dreams={dreams} groups={constellationGroups} colour={theme.connections} focused={focusedConstellation} quality={renderProfile.effectiveQuality}/>:null}
          {sculpturePlan.batches.map((batch,i)=><DenseSculptures key={'dense:'+sculpturePlan.batchKeys[i]} dreams={batch} quality={batchQuality} sceneCount={dreams.length} material={material} reduceMotion={reduceMotion} onPress={focusDream}/>)}
          {sculpturePlan.individual.map((dream) => (
            <DreamOrb key={dream.id} dream={dream} selected={selectedDreamId === dream.id} resonance={resonance.get(dream.id)??0} resonanceSource={selectedDreamId} material={material} quality={renderProfile.effectiveQuality} sceneCount={dreams.length} reduceMotion={reduceMotion} onPress={focusDream} />
          ))}
          {showPhenomena&&(phenomenon||!selectedDreamId)?<PhenomenonField replay={replay} selected={selectedDreamId} event={phenomenon} events={phenomena} dreams={dreams} reduceMotion={reduceMotion||batchQuality==='battery'} limit={batchQuality==='battery'?3:6} onTravel={travelPhenomenon} onDiscover={discoverPhenomenon}/>:null}
          <CameraRig framing={selectedDreamId||constellationGroups?.length?null:{points:dreams,fit:overview.distance,aspect:width/height,pad:overviewSculpturePadding(dreams.length)/1.18}} control={control} reduceMotion={reduceMotion} />
          {showHorizon&&horizon?<HorizonProbe key={horizonScope} routes={horizon} width={width} height={height} topInset={horizonTop} bottomInset={horizonBottom} onRoutes={acceptHorizon}/>:null}
          {onPerformanceSample?<CameraContinuityProbe control={control} fit={routeFrame?.distance??(selectedDreamId?focusedDistance:(groupFrame??overview).distance)} width={width} height={height} sequence={handledCommand} active={active}/>:null}
          <MaterialFrameProbe active={active} material={material} scope={JSON.stringify(!showPhenomena?['hidden']:phenomenon?['encounter',phenomenon.key]:['survey',phenomena.map(p=>p.key)])+':'+theme.key+':'+renderProfile.nebulaOctaves+':'+rendererKey+':'+sceneKey+':'+selectedDreamId+':'+batchQuality+':'+reduceMotion +':'+drift+':'+waves+':'+connections.length+':'+focusedConstellation+':'+JSON.stringify(constellationGroups?.map(g=>[g.key,g.ids])??[])}/>
          {showLabels&&constellationGroups?<FormationLabelProbe dreams={dreams} groups={constellationGroups} width={width} height={height} onLabels={setLabels}/>:null}
          {onPerformanceSample||quality==='auto'?<FrameProbe active={active} scope={performanceScope+':'+dprScale} nodes={dreams.length} quality={renderProfile.effectiveQuality} onSample={handleFrameSample}/>:null}
        </Canvas>
      </DreamMapErrorBoundary>
      {showPhenomena&&!encounterOpen&&phenomena.length>0?<View testID="phenomenon-controls" pointerEvents="box-none" style={[styles.phenomena,{top:Math.max(8,horizonTop+8)}]}><Pressable accessibilityRole="button" accessibilityLabel="Explore dream phenomena" onPress={nextPhenomenon} style={styles.phenomenonButton}><Text style={styles.phenomenonText}>✧ Phenomena · {phenomena.length}</Text></Pressable></View>:null}
      {showHorizon&&horizonSnapshot?.scope===horizonScope?<HorizonOverlay routes={horizonSnapshot.routes} onTravel={id=>{const dream=dreams.find(d=>d.id===id);if(dream&&horizon?.some(r=>r.id===id))focusDream(dream);}}/>:null}
      {showLabels?<View pointerEvents="box-none" style={StyleSheet.absoluteFill}>{labels.map(l=><Pressable key={l.key} testID="formation-map-label" accessibilityRole="button" accessibilityLabel={'Focus '+l.label+' on map'} onPress={()=>onFocusFormation?.(l.key)} style={{position:'absolute',left:l.x,top:l.y,width:l.width,height:l.height,justifyContent:'center',alignItems:'center',borderRadius:10,backgroundColor:'#101727E0',borderWidth:1,borderColor:formationColour(l.key)}}><Text numberOfLines={2} style={{color:formationColour(l.key),fontSize:11,fontWeight:'600',textAlign:'center'}}>{l.label}</Text></Pressable>)}</View>:null}
    </View>
      {encounterOpen&&phenomenon?<View testID="phenomenon-controls" style={[styles.encounterDock,compactDock&&styles.stackedDock,horizonTop>0&&[styles.immersiveEncounter,{bottom:horizonBottom+8}]]}>
        <View style={[styles.encounterCopy,compactDock&&styles.stackedCopy]}>
          <Text accessibilityLiveRegion="polite" numberOfLines={2} style={[styles.phenomenonTitle,{color:phenomenonColours[phenomenon.kind]}]}>{historyView&&routeFrame?historyView.progress+' · '+historyView.label:phenomenon.title}</Text>
          <Text numberOfLines={2} style={styles.phenomenonDetail}>{historyView&&routeFrame?historyView.shortDate+' · '+historyView.elapsed:historyView&&historyView.later?historyView.label+' · '+historyView.progress:phenomenon.detail}</Text>
          {stops&&stops.length>1&&stopIndex>=0?<View pointerEvents="none" style={styles.routeTrack}>
            <View style={[styles.routeTrail,{width:`${100*stopIndex/(stops.length-1)}%`}]}>
              <View style={styles.routeStar}/>
            </View>
          </View>:null}
        </View>
        <View style={[styles.phenomenonRow,compactDock&&styles.stackedRow]}>
          {survey&&selectedDreamId&&phenomenon.ids.includes(selectedDreamId)?<Pressable accessibilityRole="button" accessibilityLabel={routeFrame?'Focus current dream':'Show full dream route'} accessibilityState={{selected:Boolean(routeFrame)}} onPress={()=>setSurveyKey(routeFrame?null:phenomenon.key)} style={[styles.phenomenonButton,routeFrame&&{borderColor:phenomenonColours[phenomenon.kind]}]}><Text style={styles.phenomenonText}>{routeFrame?'Focus':'Route'}</Text></Pressable>:null}
          {historyView&&routeFrame?<>{(['earlier','later'] as const).map(direction=>{
            const id=historyView[direction],label=direction==='earlier'?'Earlier':'Later';
            return <Pressable key={direction} accessibilityRole="button" accessibilityLabel={label+' dream in current'} accessibilityState={{disabled:!id}} disabled={!id} onPress={()=>{stopReplay();moveInCurrent(id);}} style={[styles.phenomenonButton,!id&&{opacity:.46}]}><Text style={[styles.phenomenonText,compactDock&&(canReplay||width<390)&&{fontSize:24}]}>{compactDock&&(canReplay||width<390)?(direction==='earlier'?'‹':'›'):label}</Text></Pressable>;
          })}
          {canReplay?<Pressable accessibilityRole="button" accessibilityLabel={replay?'Pause dream current':'Play dream current'} onPress={replay?stopReplay:startReplay} style={[styles.phenomenonButton,{borderColor:'#FFE4A6',backgroundColor:replay?'#53374A':'#282039'}]}><Text style={[styles.phenomenonText,{color:'#FFE4A6'}]}>{replay?'Pause':'Play'}</Text></Pressable>:null}
          </>:<>
          <Pressable accessibilityRole="button" accessibilityLabel="Travel to next phenomenon evidence dream" onPress={()=>{const id=evidenceStep(phenomenon,selectedDreamId);if(id)travelPhenomenon(id);}} style={styles.phenomenonButton}><Text style={styles.phenomenonText}>Travel</Text></Pressable>
          {phenomena.length>1?<Pressable accessibilityRole="button" accessibilityLabel="Next dream phenomenon" onPress={nextPhenomenon} style={styles.phenomenonButton}><Text style={styles.phenomenonText}>Next</Text></Pressable>:null}
          </>}
          <Pressable accessibilityRole="button" accessibilityLabel="Close dream phenomena" onPress={()=>setPhenomenonKey(null)} style={styles.phenomenonButton}><Text style={styles.phenomenonText}>×</Text></Pressable>
        </View>
      </View>:null}
    </View>
  );
}

const styles = StyleSheet.create({
 fill:{flex:1,backgroundColor:'#03030A'},
 phenomena:{position:'absolute',right:8,maxWidth:'80%',alignItems:'flex-end'},
 encounterDock:{flexShrink:0,flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:5,paddingHorizontal:8,paddingVertical:5,borderTopWidth:1,borderColor:'#76CFD080',backgroundColor:'#081722'},
 immersiveEncounter:{position:'absolute',left:8,right:8,borderWidth:1,borderRadius:12,backgroundColor:'#081722ED'},
 stackedDock:{flexDirection:'column',flexWrap:'nowrap',alignItems:'stretch',gap:7},
 stackedCopy:{flexGrow:0,flexBasis:'auto',paddingHorizontal:4},
 stackedRow:{justifyContent:'space-between',flexShrink:0},
 routeTrack:{height:2,marginHorizontal:4,marginVertical:4,borderRadius:1,backgroundColor:'#354058'},
 routeTrail:{height:2,backgroundColor:'#E0B777',borderRadius:1},
 routeStar:{position:'absolute',right:-4,top:-3,width:8,height:8,borderRadius:4,backgroundColor:'#FFF1BE',borderWidth:1,borderColor:'#FFCC78'},
 encounterCopy:{flexGrow:1,flexBasis:120,minWidth:0,gap:2},
 phenomenonTitle:{fontSize:14,fontWeight:'700'},
 phenomenonDetail:{color:'#C5D5DD',fontSize:12},
 phenomenonRow:{flexDirection:'row',flexWrap:'wrap',gap:4,flexShrink:1,maxWidth:'100%'},
 phenomenonButton:{minHeight:44,minWidth:44,justifyContent:'center',alignItems:'center',paddingHorizontal:6,borderRadius:9,borderWidth:1,borderColor:'#55828C',backgroundColor:'#102533'},
 phenomenonText:{fontSize:12,color:'#C9F3ED',fontWeight:'600'},
});

