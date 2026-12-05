import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View,useWindowDimensions } from 'react-native';
import { Canvas } from '@react-three/fiber';
import { FogExp2 } from 'three';
import type { DreamConnection, DreamRecord } from '@/core/models';
import { CameraRig } from './CameraRig';
import { DreamConnections } from './DreamConnections';
import { DreamMapErrorBoundary } from './DreamMapErrorBoundary';
import { DreamOrb } from './DreamOrb';
import { NebulaDome } from './NebulaDome';
import { StarField } from './StarField';
import type { MapCameraControl } from './types';
import { MAP_THEMES, type MapThemeKey } from './theme';
import { mapRenderProfile } from '@/core/map/renderPolicy';
import { focusDistanceForViewport,zoomDistance,orbitYaw,type CameraCommand } from '@/core/map/mapExploration';
import { constellationFrame, directResonance } from '@/core/map/livingUniverse';
import type { UniverseMaterial } from '@/core/map/universePreferences';
import { ConstellationThreads } from './ConstellationThreads';

export type DreamMapRendererStatus = 'waiting' | 'ready' | 'error';

interface Props {
  active: boolean;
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
  onRendererStatus?: (status: DreamMapRendererStatus, detail?: string) => void;
}

export function CinematicDreamMap({ active, dreams, connections, selectedDreamId, reduceMotion, quality, themeKey, onSelectDream, onClearSelection, onRendererStatus, material='original', waves=true, drift=true, constellationGroups,focusedConstellation=null,cameraCommand=null }: Props) {
  const {width,height}=useWindowDimensions();
  const focusedDistance=focusDistanceForViewport(width,height);
  const theme = MAP_THEMES[themeKey];
  const resonance=useMemo(()=>waves?directResonance(connections,selectedDreamId):new Map<string,number>(),[connections,selectedDreamId,waves]);
  const control = useRef<MapCameraControl>({ yaw: 0.25, pitch: 0.12, distance: 12, target: [0, 0, 0], autoDrift: true });
  const handledCommand=useRef(0);
  const pinchDistance = useRef<number | null>(null);
  const lastGesture = useRef({ dx: 0, dy: 0 });
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [rendererRetry, setRendererRetry] = useState(0);
  const renderProfile = useMemo(() => mapRenderProfile(quality, dreams.length), [quality, dreams.length]);
  const rendererKey = `${themeKey}:${renderProfile.effectiveQuality}:${rendererRetry}`;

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
      if (!selectedDreamId && !focusedConstellation) control.current.autoDrift = drift && !reduceMotion;
    }, delay);
  }, [clearAutoResume, selectedDreamId,drift,reduceMotion,focusedConstellation]);

  useEffect(() => () => clearAutoResume(), [clearAutoResume]);

  useEffect(() => {
    onRendererStatus?.('waiting');
  }, [onRendererStatus, rendererKey]);

  const onlyOrb = dreams.length === 1 ? dreams[0]?.position : undefined;
  const overviewDistance=useMemo(()=>constellationGroups?Math.min(38,dreams.reduce((max,d)=>Math.max(max,Math.abs(d.position.x)*3.3+3,Math.abs(d.position.y)*2.5+3,Math.abs(d.position.z)*1.5+3),12)):12,[constellationGroups,dreams]);
  const groupFrame=useMemo(()=>{const g=constellationGroups?.find(x=>x.key===focusedConstellation);return g?constellationFrame(dreams,g.ids):null;},[dreams,constellationGroups,focusedConstellation]);
  const resetView = useCallback(() => {
    clearAutoResume();
    control.current.target = onlyOrb ? [onlyOrb.x, onlyOrb.y, onlyOrb.z] : [0, 0, 0];
    control.current.distance = onlyOrb ? 7 : overviewDistance;
    control.current.autoDrift = drift && !reduceMotion;
  }, [clearAutoResume, onlyOrb,drift,reduceMotion,overviewDistance]);

  useEffect(() => {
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
  }, [clearAutoResume, dreams, resetView, selectedDreamId,groupFrame,focusedDistance]);

  useEffect(()=>{
    if(!cameraCommand||cameraCommand.sequence<=handledCommand.current)return;
    handledCommand.current=cameraCommand.sequence;clearAutoResume();
    if(cameraCommand.kind==='reset'){control.current.yaw=.25;control.current.pitch=.12;resetView();return;}
    if(cameraCommand.kind==='left'||cameraCommand.kind==='right')control.current.yaw=orbitYaw(control.current.yaw,cameraCommand.kind);
    else control.current.distance=zoomDistance(control.current.distance,cameraCommand.kind,constellationGroups?38:28);
    control.current.autoDrift=false;scheduleAutoResume();
  },[cameraCommand,clearAutoResume,resetView,scheduleAutoResume,constellationGroups]);

  const panResponder = useMemo(
    () => PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, state) => Math.abs(state.dx) + Math.abs(state.dy) > 4,
      onPanResponderGrant: (event) => {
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
            control.current.distance = Math.max(2.4, Math.min(constellationGroups?38:28, control.current.distance * ratio));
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
    [clearAutoResume, scheduleAutoResume,constellationGroups],
  );

  const focusDream = (dream: DreamRecord) => {
    clearAutoResume();
    control.current.autoDrift = false;
    control.current.target = [dream.position.x, dream.position.y, dream.position.z];
    control.current.distance = focusedDistance;
    onSelectDream(dream);
  };

  const retryRenderer = () => {
    onRendererStatus?.('waiting');
    setRendererRetry((value) => value + 1);
  };

  return (
    <View style={[styles.fill, { backgroundColor: theme.background }]} {...panResponder.panHandlers}>
      <DreamMapErrorBoundary
        resetKey={rendererKey}
        onError={(error) => onRendererStatus?.('error', error.message)}
        onRetry={retryRenderer}
      >
        <Canvas
          frameloop={active ? 'always' : 'never'}
          key={rendererKey}
          style={styles.fill}
          dpr={renderProfile.dprMin === renderProfile.dprMax ? renderProfile.dprMin : [renderProfile.dprMin, renderProfile.dprMax]}
          camera={{ fov: 54, near: 0.08, far: 110, position: [0, 1, 12] }}
          gl={{ antialias: renderProfile.antialias, alpha: false, powerPreference: renderProfile.effectiveQuality === 'battery' ? 'low-power' : 'high-performance' }}
          onPointerMissed={() => {
            resetView();
            onClearSelection?.();
          }}
          onCreated={({ scene }) => {
            scene.fog = new FogExp2(theme.background, 0.028);
            onRendererStatus?.('ready');
          }}
        >
          <ambientLight intensity={0.34} />
          <directionalLight position={[6, 10, 8]} intensity={1.1} color={theme.keyLight} />
          <pointLight position={[-8, -4, 5]} intensity={2.2} distance={22} color={theme.fillLight} />
          <NebulaDome reduceMotion={reduceMotion} theme={theme} nebulaOctaves={renderProfile.nebulaOctaves} widthSegments={renderProfile.nebulaWidthSegments} heightSegments={renderProfile.nebulaHeightSegments} />
          <StarField count={renderProfile.starCount} reduceMotion={reduceMotion} colour={theme.stars} />
          <DreamConnections dreams={dreams} connections={connections} reduceMotion={reduceMotion} colour={theme.connections} maxAnimatedPulses={renderProfile.maxAnimatedPulses} selectedId={waves?selectedDreamId:null} />
          {constellationGroups?.length?<ConstellationThreads dreams={dreams} groups={constellationGroups} colour={theme.connections} focused={focusedConstellation}/>:null}
          {dreams.map((dream) => (
            <DreamOrb key={dream.id} dream={dream} selected={selectedDreamId === dream.id} resonance={resonance.get(dream.id)??0} resonanceSource={selectedDreamId} material={material} quality={renderProfile.effectiveQuality} reduceMotion={reduceMotion} onPress={focusDream} />
          ))}
          <CameraRig control={control} reduceMotion={reduceMotion} />
        </Canvas>
      </DreamMapErrorBoundary>
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1, backgroundColor: '#03030A' } });
