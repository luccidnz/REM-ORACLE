import { useMemo } from 'react';
import { BackSide, Color } from 'three';
import { useFrame } from '@react-three/fiber/native';
import type { MapThemeDefinition } from './theme';

import { vertexShader, createFragmentShader } from './nebulaShaders';

interface Props {
  reduceMotion?: boolean;
  theme: MapThemeDefinition;
  nebulaOctaves: number;
  widthSegments: number;
  heightSegments: number;
}

export function NebulaDome({ reduceMotion = false, theme, nebulaOctaves, widthSegments, heightSegments }: Props) {
  const fragmentShader = useMemo(() => createFragmentShader(nebulaOctaves), [nebulaOctaves]);
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uVoid: { value: new Color(theme.voidColour) },
    uPrimary: { value: new Color(theme.primaryNebula) },
    uSecondary: { value: new Color(theme.secondaryNebula) },
  }), [theme]);
  useFrame((state) => {
    uniforms.uTime.value = reduceMotion ? 0 : state.clock.elapsedTime;
  });
  return (
    <mesh frustumCulled={false} renderOrder={-100}>
      <sphereGeometry args={[1, widthSegments, heightSegments]} />
      <shaderMaterial vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} side={BackSide} depthWrite={false} depthTest={false} />
    </mesh>
  );
}
