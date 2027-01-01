import { useEffect, useMemo, useRef } from 'react';
import type { ThreeEvent, useFrame as frameHook } from '@react-three/fiber';
import { AdditiveBlending, BackSide, Color, DoubleSide, Group, ShaderMaterial } from 'three';
import { bindDreamPresence } from './DreamPresence';
import type { DreamRecord } from '@/core/models';
import { sculptureScale,sculptureDetail } from '@/core/map/mapExploration';
import { orbAppearance, orbFamilies,astralMotion } from '@/core/map/orbAppearance';
import type { EffectiveMapQuality } from '@/core/map/renderPolicy';
import { createOrbGeometry } from './orbGeometry';
import { MATERIALS,type UniverseMaterial } from '@/core/map/universePreferences';
import { livingOrbVertex, orbVertex, orbFragment,batteryOrbFragment } from './astralMaterials';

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
    const shape = useMemo(() => orbAppearance(dream.id), [dream.id]);
    const detail=sculptureDetail(quality,sceneCount,selected);
    const geometry = useMemo(() => createOrbGeometry(shape, detail), [shape, detail]);
    useEffect(() => () => geometry.dispose(), [geometry]);
    const uniforms = useMemo(() => ({
      uLife: { value: 0 }, uBody: { value: new Color(shape.primary) }, uRim: { value: new Color(shape.glow) },
      uAccent: { value: new Color(shape.accent) }, uPhase: { value: shape.phase },
      uTime: { value: 0 }, uFocus: { value: 0 }, uLucid: { value: 0 },
      uFamily: { value: orbFamilies.indexOf(shape.family) }, uKept: { value: 0 }, uResonance:{value:0},uFinish:{value:MATERIALS.indexOf(material)},
    }), [shape,material]);
    // Own the actual Three material rather than asking Fiber to merge uniforms.
    // The geometry and mesh remain mounted; only the optical material changes.
    const opticalMaterial=useMemo(()=>new ShaderMaterial({uniforms,vertexShader:detail==='battery'?orbVertex:livingOrbVertex,fragmentShader:detail==='battery'?batteryOrbFragment:orbFragment,side:DoubleSide,transparent:shape.family==='veil',depthWrite:shape.family!=='veil'}),[uniforms,shape.family,detail]);
    useEffect(()=>()=>opticalMaterial.dispose(),[opticalMaterial]);
    const corona=useMemo(()=>selected&&quality==='high'&&!reduceMotion?
      new ShaderMaterial({uniforms,vertexShader:livingOrbVertex,fragmentShader:coronaFragment,
        transparent:true,depthWrite:false,side:BackSide,blending:AdditiveBlending}):null,
      [selected,quality,reduceMotion,uniforms]);
    useEffect(()=>()=>corona?.dispose(),[corona]);
    const baseScale = sculptureScale(dream.analysis.emotionalIntensity,dream.isLucid,sceneCount);
    useFrame(({ clock }, delta) => {
      if (!root.current || !body.current) return;
      const t = reduceMotion ? 0 : clock.elapsedTime;
      // R3F can retain a mounted uniform map distinct from the incoming object.
      const live=opticalMaterial.uniforms;
      live.uTime!.value = t;
      const life = live.uLife!;
      const target = selected ? 1 : 0;
      life.value = reduceMotion || detail === 'battery' ? 0 :
        life.value + (target - life.value) * (1 - Math.exp(-Math.min(delta,.1)*5));
      if (!selected && life.value < .001) life.value = 0;
      live.uFocus!.value = selected ? 1 : 0;
      live.uLucid!.value = dream.isLucid ? 1 : 0;
      waveAge.current+=Math.min(delta,.1);
      const arrival=Math.max(0,Math.min(1,(waveAge.current-.90)*2.1));
      live.uResonance!.value = resonance*(reduceMotion?1:arrival*(.70+.30*Math.sin(waveAge.current*2.2)));
      live.uKept!.value = dream.isPinned ? 1 : dream.isFavourite ? .65 : 0;
      // World-space orientation: orbit reveals depth instead of a billboard.
      const motion=astralMotion(shape,t,reduceMotion);
      root.current.rotation.y = motion.yaw;
      root.current.position.y = dream.position.y + motion.bob;
      const scale = baseScale * (selected ? 1.28 : 1+resonance*.12);
      const easing = reduceMotion ? 1 : 1 - Math.exp(-delta * 8);
      root.current.scale.setScalar(root.current.scale.x + (scale - root.current.scale.x) * easing);
      body.current.rotation.set(
        motion.pitch,
        motion.roll,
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
          <mesh geometry={geometry} material={opticalMaterial} onClick={select} />
          {corona?<mesh geometry={geometry} material={corona} scale={1.08} raycast={()=>null}/>:null}
          {selected&&quality!=='battery'?<DreamPresence dreamId={dream.id} quality={quality} reduceMotion={reduceMotion}/>:null}
        </group>
        {/* Negative space within each sculpture is tappable as part of the dream. */}
        <mesh visible={false} onClick={select}>
          <sphereGeometry args={[1.8, 12, 8]} />
        </mesh>
      </group>
    );
  };
}


// Trace the same moving silhouette, including the gaps between shards.
const coronaFragment=`
 varying vec2 vUv;
 varying vec3 vN;
 varying vec3 vView;
 uniform vec3 uRim;
 uniform vec3 uAccent;
 uniform float uTime;
 uniform float uPhase;
 void main(){
   float edge=1.0-clamp(abs(dot(normalize(vN+vec3(.0001)),normalize(vView+vec3(.0001)))),0.0,1.0);
   float wave=.5+.5*sin(vUv.x*12.566+uPhase-uTime*1.35);
   gl_FragColor=vec4(mix(uRim,uAccent,wave),(.08+.32*edge*edge)*(.58+.42*wave));
 }
`;
