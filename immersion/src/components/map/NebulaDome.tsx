import { useEffect,useMemo,useRef } from 'react';
import { BackSide, Color,ShaderMaterial,Vector4 } from 'three';
import {nebulaProfile,realmTopology,advanceSkyTime} from '@/core/map/nebulaProfile';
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
  const uniforms = useMemo(() => {const profile=nebulaProfile(theme.key);return ({
    uTime: { value: 0 },
    uRealm: { value: realmTopology(theme.key) },
    uVoid: { value: new Color(theme.voidColour) },
    uPrimary: { value: new Color(theme.primaryNebula) },
    uSecondary: { value: new Color(theme.secondaryNebula) },
    uField:{value:new Vector4(profile.cos,profile.sin,profile.fold,profile.offset)},
  });}, [theme]);
  const material=useMemo(()=>new ShaderMaterial({vertexShader,fragmentShader,uniforms,side:BackSide,depthWrite:false,depthTest:false}),[fragmentShader,uniforms]);
  useEffect(()=>()=>material.dispose(),[material]);
  const age=useRef(0);
  useFrame((_state,delta) => {
    age.current=advanceSkyTime(age.current,delta,reduceMotion);
    material.uniforms.uTime!.value=age.current;
  });
  return (
    <mesh frustumCulled={false} renderOrder={-100}>
      <sphereGeometry args={[1, widthSegments, heightSegments]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}
