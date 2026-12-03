import { useMemo, useRef, useState } from 'react';
import { AdditiveBlending, Color, Group, Mesh } from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber/native';
import type { DreamRecord } from '@/core/models';
import { orbAppearance } from '@/core/map/orbAppearance';
import { seededUnit } from '@/utils/hash';

import { orbFragment, orbVertex } from './astralMaterials';

interface DreamOrbProps {
  dream: DreamRecord;
  selected: boolean;
  reduceMotion: boolean;
  onPress: (dream: DreamRecord) => void;
}

export function DreamOrb({ dream, selected, reduceMotion, onPress }: DreamOrbProps) {
  const group = useRef<Group>(null);
  const core = useRef<Mesh>(null);
  const [pressed, setPressed] = useState(false);
  const appearance = useMemo(() => orbAppearance(dream.id), [dream.id]);
  const uniforms = useMemo(() => ({
    uBody: { value: new Color(appearance.primary) },
    uRim: { value: new Color(appearance.glow) },
    uSurface: { value: appearance.surfaceIndex },
    uPhase: { value: appearance.phase },
  }), [appearance]);
  const seed = seededUnit(dream.id, 'orb-phase') * Math.PI * 2;
  const baseScale = 0.28 + dream.analysis.emotionalIntensity * 0.17 + (dream.isLucid ? 0.06 : 0);

  useFrame((state, delta) => {
    if (!group.current || !core.current) return;
    const t = state.clock.elapsedTime + seed;
    const pulse = reduceMotion ? 1 : 1 + Math.sin(t * 1.25) * 0.035 + Math.sin(t * 0.37) * 0.02;
    const target = (selected ? 1.22 : pressed ? 1.12 : 1) * baseScale * pulse;
    const current = group.current.scale.x;
    const next = current + (target - current) * Math.min(1, delta * 7);
    group.current.scale.setScalar(next);
    if (!reduceMotion) {
      group.current.position.y = dream.position.y + Math.sin(t * 0.42) * 0.08;
      core.current.rotation.y += delta * (0.18 + seed * 0.01);
      core.current.rotation.x += delta * 0.07;
    }
  });

  const handlePress = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onPress(dream);
  };

  return (
    <group ref={group} position={[dream.position.x, dream.position.y, dream.position.z]} scale={baseScale}>
      <mesh
        ref={core}
        rotation={[0, appearance.phase, appearance.tilt]}
        onClick={handlePress}
        onPointerDown={() => setPressed(true)}
        onPointerUp={() => setPressed(false)}
      >
        {appearance.surface === 'faceted'
          ? <icosahedronGeometry args={[1, 1]} />
          : <sphereGeometry args={[1, 24, 16]} />}
        <shaderMaterial uniforms={uniforms} vertexShader={orbVertex} fragmentShader={orbFragment} />
      </mesh>
      <mesh scale={1.35}>
        <sphereGeometry args={[1, 24, 18]} />
        <meshBasicMaterial color={appearance.glow} transparent opacity={selected ? 0.2 : 0.11} depthWrite={false} blending={AdditiveBlending} />
      </mesh>
      <mesh scale={1.75}>
        <sphereGeometry args={[1, 20, 14]} />
        <meshBasicMaterial color={appearance.primary} transparent opacity={selected ? 0.08 : 0.035} depthWrite={false} blending={AdditiveBlending} />
      </mesh>
      {dream.isLucid || selected ? (
        <mesh rotation={[1.14, 0.18, -0.28]}>
          <torusGeometry args={[1.22, 0.035, 8, 64]} />
          <meshBasicMaterial color={dream.isLucid ? "#EBD5A1" : appearance.glow} transparent opacity={0.72} blending={AdditiveBlending} />
        </mesh>
      ) : null}
    </group>
  );
}
