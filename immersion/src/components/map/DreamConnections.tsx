import { useEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, LineBasicMaterial, LineSegments, Mesh } from 'three';
import { useFrame } from '@react-three/fiber/native';
import type { DreamConnection, DreamRecord } from '@/core/models';
import { connectionColourForReasons } from '@/core/map/renderPolicy';

import { threadEmphasis,overviewThreadGain } from '@/core/map/mapExploration';
import {resonanceCurve,resonanceLight} from '@/core/map/resonancePath';

const ARC_SEGMENTS = 10;

interface Props {
  dreams: DreamRecord[];
  connections: DreamConnection[];
  reduceMotion: boolean;
  colour?: string;
  maxAnimatedPulses?: number;
  selectedId?: string|null;
  waves?:boolean;
}

export function DreamConnections({ dreams, connections, reduceMotion, colour = '#9A83FF', maxAnimatedPulses = 14,selectedId=null,waves=true }: Props) {
  const lines = useRef<LineSegments>(null);
  const dreamMap = useMemo(() => new Map(dreams.map((dream) => [dream.id, dream])), [dreams]);
  const visible = useMemo(() => connections.filter((connection) => dreamMap.has(connection.fromDreamId) && dreamMap.has(connection.toDreamId)), [connections, dreamMap]);
  const focused=useMemo(()=>selectedId?visible.filter(c=>c.fromDreamId===selectedId||c.toDreamId===selectedId).sort((a,b)=>b.score-a.score):[],[visible,selectedId]);
  const geometry = useMemo(() => {
    const positions = new Float32Array(visible.length * ARC_SEGMENTS * 6);
    const colours = new Float32Array(visible.length * ARC_SEGMENTS * 6);
    visible.forEach((connection, index) => {
      const a = dreamMap.get(connection.fromDreamId)!;
      const b = dreamMap.get(connection.toDreamId)!;
      const semantic = new Color(connection.reasons.length ? connectionColourForReasons(connection.reasons) : colour);
      const emphasis=threadEmphasis(connection.score,Boolean(selectedId),connection.fromDreamId===selectedId||connection.toDreamId===selectedId)*overviewThreadGain(dreams.length,visible.length,Boolean(selectedId));
      const curve=resonanceCurve(a.position,b.position,connection.id);
      for (let segment = 0; segment < ARC_SEGMENTS; segment++) {
        for (let endpoint = 0; endpoint < 2; endpoint++) {
          const t = (segment + endpoint) / ARC_SEGMENTS;
          const offset = ((index * ARC_SEGMENTS + segment) * 2 + endpoint) * 3;
          const p=curve(t);
          positions.set([p.x,p.y,p.z],offset);
          const light=resonanceLight(t)*emphasis;
          colours.set([semantic.r * light, semantic.g * light, semantic.b * light], offset);
        }
      }
    });
    const result = new BufferGeometry();
    result.setAttribute('position', new BufferAttribute(positions, 3));
    result.setAttribute('color', new BufferAttribute(colours, 3));
    return result;
  }, [visible, dreamMap, colour,selectedId,dreams.length]);
  const material = useMemo(() => new LineBasicMaterial({ color: '#FFFFFF', vertexColors: true, transparent: true, opacity: 0.28, depthWrite: false, blending: AdditiveBlending }), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame((state) => {
    if (lines.current) {
      const mat = lines.current.material as LineBasicMaterial;
      mat.opacity = reduceMotion||!waves ? 0.48 : 0.45 + Math.sin(state.clock.elapsedTime * 0.55) * 0.035;
    }
  });
  return (
    <group>
      <lineSegments ref={lines} geometry={geometry} material={material} />
      {waves&&!reduceMotion ? (selectedId?focused:visible).slice(0, selectedId?maxAnimatedPulses:Math.min(3,maxAnimatedPulses)).map((connection, index) => (
        <EnergyPulse key={connection.id} connection={connection} index={index} dreamMap={dreamMap} fallbackColour={colour} sourceId={selectedId} />
      )) : null}
    </group>
  );
}

function EnergyPulse({ connection, index, dreamMap, fallbackColour,sourceId }: { connection: DreamConnection; index: number; dreamMap: Map<string, DreamRecord>; fallbackColour: string;sourceId:string|null }) {
  const ref = useRef<Mesh>(null);
  const waveAge=useRef(0);
  useEffect(()=>{waveAge.current=0;},[sourceId]);
  const a = dreamMap.get(connection.fromDreamId)!;
  const b = dreamMap.get(connection.toDreamId)!;
  const curve=useMemo(()=>resonanceCurve(a.position,b.position,connection.id),[a,b,connection.id]);
  const pulseColour = connection.reasons.length ? connectionColourForReasons(connection.reasons) : fallbackColour;
  useFrame((state,delta) => {
    if (!ref.current) return;
    waveAge.current+=Math.min(delta,.1);
    const progress=sourceId?(waveAge.current*(.68+connection.score*.18))%1:(state.clock.elapsedTime*(.08+connection.score*.14)+index*.127)%1;
    const t=sourceId===connection.toDreamId?1-progress:progress;
    const point=curve(t);ref.current.position.set(point.x,point.y,point.z);
    const pulse = (sourceId?0.052:0.028) + Math.sin(t * Math.PI) * 0.024;
    ref.current.scale.setScalar(pulse);
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshBasicMaterial color={pulseColour} transparent opacity={0.88} blending={AdditiveBlending} depthWrite={false} />
    </mesh>
  );
}
