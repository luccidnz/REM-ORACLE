import { useEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, PointsMaterial } from 'three';
import { useFrame } from '@react-three/fiber/native';
import { seededUnit } from '@/utils/hash';

export function StarField({ count = 900, radius = 48, reduceMotion = false, colour = '#DCCEFF' }: { count?: number; radius?: number; reduceMotion?: boolean; colour?: string }) {
  const points = useRef<Points>(null);
  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const brightness = new Float32Array(count * 3);
    const sizes=new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const u = seededUnit('star-u', String(i * 2654435761));
      const v = seededUnit('star-v', String(i * 2654435761));
      const r = radius * (0.35 + seededUnit('star-r', String(i * 2654435761)) * 0.65);
      const magnitude=seededUnit('star-magnitude',String(i*2654435761));
      const light = 0.24 + .76 * Math.pow(magnitude,1.6);
      sizes[i]=.62+1.6*Math.pow(magnitude,3.2);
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
    result.setAttribute('starSize',new BufferAttribute(sizes,1));
    return result;
  }, [count, radius]);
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
