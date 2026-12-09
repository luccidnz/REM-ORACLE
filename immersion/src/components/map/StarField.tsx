import { useEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, Points, PointsMaterial } from 'three';
import { useFrame } from '@react-three/fiber/native';
import {createStarFieldGeometry} from './starFieldGeometry';

export function StarField({ count = 900, radius = 48, reduceMotion = false, colour = '#DCCEFF' }: { count?: number; radius?: number; reduceMotion?: boolean; colour?: string }) {
  const points = useRef<Points>(null);
  const geometry=useMemo(()=>createStarFieldGeometry(count,radius),[count,radius]);
  const material = useMemo(
    () => {
      const stars = new PointsMaterial({ color: colour, vertexColors: true, fog: false, size: 0.095, transparent: true, opacity: 0.72, depthWrite: false, blending: AdditiveBlending });
      stars.onBeforeCompile = shader => {
        shader.vertexShader='attribute float starSize;\n'+shader.vertexShader.replace('gl_PointSize = size;','gl_PointSize = size * starSize;');
        shader.fragmentShader = shader.fragmentShader.replace('#include <alphamap_fragment>', `
          #include <alphamap_fragment>
          diffuseColor.a *= 1.0 - smoothstep(0.12, 0.50, length(gl_PointCoord - vec2(0.5)));
        `);
      };
      return stars;
    },
    [colour],
  );

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame((state, delta) => {
    if (!reduceMotion && points.current) {
      points.current.rotation.y += delta * 0.004;
      points.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.03) * 0.025;
    }
  });

  return <points ref={points} geometry={geometry} material={material} />;
}
