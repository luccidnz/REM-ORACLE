import { useEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, LineBasicMaterial, LineSegments, Mesh, Vector3 } from 'three';
import { useFrame } from '@react-three/fiber/native';
import type { DreamConnection, DreamRecord } from '@/core/models';
import { connectionColourForReasons } from '@/core/map/renderPolicy';

import { threadEmphasis,overviewThreadGain } from '@/core/map/mapExploration';
import { threadLift } from './astralMaterials';

const ARC_SEGMENTS = 5;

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
      const dx = b.position.x - a.position.x;
      const dy = b.position.y - a.position.y;
      const dz = b.position.z - a.position.z;
      const length = Math.hypot(dx, dy, dz);
      for (let segment = 0; segment < ARC_SEGMENTS; segment++) {
        for (let endpoint = 0; endpoint < 2; endpoint++) {
          const t = (segment + endpoint) / ARC_SEGMENTS;
          const offset = ((index * ARC_SEGMENTS + segment) * 2 + endpoint) * 3;
          positions.set([a.position.x + dx * t, a.position.y + dy * t + threadLift(length, t), a.position.z + dz * t], offset);
          const light = (.54 + .46 * Math.sin(Math.PI * t))*emphasis;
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
  const start = useMemo(() => new Vector3(a.position.x, a.position.y, a.position.z), [a]);
  const end = useMemo(() => new Vector3(b.position.x, b.position.y, b.position.z), [b]);
  const length = start.distanceTo(end);
  const pulseColour = connection.reasons.length ? connectionColourForReasons(connection.reasons) : fallbackColour;
  useFrame((state,delta) => {
    if (!ref.current) return;
    waveAge.current+=Math.min(delta,.1);
    const progress=sourceId?(waveAge.current*(.68+connection.score*.18))%1:(state.clock.elapsedTime*(.08+connection.score*.14)+index*.127)%1;
    const t=sourceId===connection.toDreamId?1-progress:progress;
    ref.current.position.lerpVectors(start, end, t);
    ref.current.position.y += threadLift(length, t);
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
