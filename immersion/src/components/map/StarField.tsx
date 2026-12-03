import { useMemo, useRef } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, PointsMaterial } from 'three';
import { useFrame } from '@react-three/fiber/native';
import { seededUnit } from '@/utils/hash';

export function StarField({ count = 900, radius = 48, reduceMotion = false, colour = '#DCCEFF' }: { count?: number; radius?: number; reduceMotion?: boolean; colour?: string }) {
  const points = useRef<Points>(null);
  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const brightness = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const u = seededUnit(String(i), 'star-u');
      const v = seededUnit(String(i), 'star-v');
      const r = radius * (0.35 + seededUnit(String(i), 'star-r') * 0.65);
      const light = 0.30 + 0.70 * u;
      brightness.set([light, light * (0.82 + 0.18 * v), light * (0.78 + 0.22 * (1 - v))], i * 3);
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const result = new BufferGeometry();
    result.setAttribute('position', new BufferAttribute(positions, 3));
    result.setAttribute('color', new BufferAttribute(brightness, 3));
    return result;
  }, [count, radius]);
  const material = useMemo(
    () => new PointsMaterial({ color: colour, vertexColors: true, size: 0.065, transparent: true, opacity: 0.72, depthWrite: false, blending: AdditiveBlending }),
    [colour],
  );

  useFrame((state, delta) => {
    if (!reduceMotion && points.current) {
      points.current.rotation.y += delta * 0.004;
      points.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.03) * 0.025;
    }
  });

  return <points ref={points} geometry={geometry} material={material} />;
}
