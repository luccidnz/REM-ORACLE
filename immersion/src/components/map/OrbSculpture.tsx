import { useEffect, useMemo, useRef } from 'react';
import type { ThreeEvent, useFrame as frameHook } from '@react-three/fiber';
import { Color, DoubleSide, Group, ShaderMaterial } from 'three';
import { bindDreamPresence } from './DreamPresence';
import type { DreamRecord } from '@/core/models';
import { sculptureScale,sculptureDetail } from '@/core/map/mapExploration';
import { orbAppearance, orbFamilies } from '@/core/map/orbAppearance';
import type { EffectiveMapQuality } from '@/core/map/renderPolicy';
import { createOrbGeometry } from './orbGeometry';
import { MATERIALS,type UniverseMaterial } from '@/core/map/universePreferences';
import { orbVertex, orbFragment } from './astralMaterials';

interface Props {
  dream: DreamRecord;
  selected: boolean;
  resonance?: number;
  resonanceSource?: string|null;
  material?: UniverseMaterial;
  reduceMotion: boolean;
  quality: EffectiveMapQuality;
  sceneCount?:number;
  onPress: (dream: DreamRecord) => void;
}

// Both Fiber hosts run the same sculpture; only the renderer-bound hook differs.
export function bindDreamOrb(useFrame: typeof frameHook) {
  const DreamPresence=bindDreamPresence(useFrame);
  return function DreamOrb({ dream, selected, reduceMotion, quality, onPress,resonance=0,resonanceSource=null,material='original',sceneCount=50 }: Props) {
    const root = useRef<Group>(null);
    const waveAge=useRef(0);
    useEffect(()=>{waveAge.current=0;},[resonance,selected,resonanceSource]);
    const body = useRef<Group>(null);
    const opticalMaterial=useRef<ShaderMaterial>(null);
    const shape = useMemo(() => orbAppearance(dream.id), [dream.id]);
    const detail=sculptureDetail(quality,sceneCount,selected);
    const geometry = useMemo(() => createOrbGeometry(shape, detail), [shape, detail]);
    useEffect(() => () => geometry.dispose(), [geometry]);
    const uniforms = useMemo(() => ({
      uBody: { value: new Color(shape.primary) }, uRim: { value: new Color(shape.glow) },
      uAccent: { value: new Color(shape.accent) }, uPhase: { value: shape.phase },
      uTime: { value: 0 }, uFocus: { value: 0 }, uLucid: { value: 0 },
      uFamily: { value: orbFamilies.indexOf(shape.family) }, uKept: { value: 0 }, uResonance:{value:0},uFinish:{value:0},
    }), [shape]);
    useEffect(()=>{const finish=MATERIALS.indexOf(material);uniforms.uFinish.value=finish;if(opticalMaterial.current)opticalMaterial.current.uniforms.uFinish!.value=finish;},[uniforms,material]);
    const baseScale = sculptureScale(dream.analysis.emotionalIntensity,dream.isLucid,sceneCount);
    useFrame(({ clock }, delta) => {
      if (!root.current || !body.current) return;
      const t = reduceMotion ? 0 : clock.elapsedTime;
      // R3F can retain a mounted uniform map distinct from the incoming object.
      const live=opticalMaterial.current?.uniforms??uniforms;
      live.uTime!.value = t;
      live.uFocus!.value = selected ? 1 : 0;
      live.uLucid!.value = dream.isLucid ? 1 : 0;
      waveAge.current+=Math.min(delta,.1);
      const arrival=Math.max(0,Math.min(1,(waveAge.current-.90)*2.1));
      live.uResonance!.value = resonance*(reduceMotion?1:arrival*(.70+.30*Math.sin(waveAge.current*2.2)));
      live.uFinish!.value=MATERIALS.indexOf(material);
      live.uKept!.value = dream.isPinned ? 1 : dream.isFavourite ? .65 : 0;
      // World-space orientation: orbit reveals depth instead of a billboard.
      root.current.rotation.y = shape.phase*.24+(reduceMotion?0:t*.045);
      root.current.position.y = dream.position.y + (reduceMotion ? 0 : .045 * Math.sin(t * .39 + shape.phase));
      const scale = baseScale * (selected ? 1.22 : 1+resonance*.10);
      const easing = reduceMotion ? 1 : 1 - Math.exp(-delta * 8);
      root.current.scale.setScalar(root.current.scale.x + (scale - root.current.scale.x) * easing);
      body.current.rotation.set(
        .11 + (reduceMotion ? 0 : .13 * Math.sin(t * .36 + shape.phase)),
        .18 * Math.sin(shape.phase) + (reduceMotion ? 0 : .34 * Math.sin(t * .29 + shape.phase)),
        shape.tilt,
      );
    });
    const select = (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation();
      onPress(dream);
    };
    return (
      <group ref={root} position={[dream.position.x, dream.position.y, dream.position.z]} scale={baseScale}>
        <group ref={body} rotation={[.11, .18 * Math.sin(shape.phase), shape.tilt]}>
          <mesh geometry={geometry} onClick={select}>
            <shaderMaterial ref={opticalMaterial} uniforms={uniforms} vertexShader={orbVertex} fragmentShader={orbFragment} side={DoubleSide} transparent={shape.family==='veil'} depthWrite={shape.family!=='veil'} />
          </mesh>
        </group>
        {selected&&quality!=='battery'?<DreamPresence dreamId={dream.id} quality={quality} reduceMotion={reduceMotion}/>:null}
        {/* Negative space within each sculpture is tappable as part of the dream. */}
        <mesh visible={false} onClick={select}>
          <sphereGeometry args={[1.8, 12, 8]} />
        </mesh>
      </group>
    );
  };
}
