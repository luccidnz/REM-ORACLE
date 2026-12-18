import type { MutableRefObject } from 'react';
import { useRef } from 'react';
import { Vector3 } from 'three';
import { useFrame, useThree } from '@react-three/fiber/native';
import type { MapCameraControl } from './types';
import {cameraOrbitDistance} from '@/core/map/mapExploration';

export function CameraRig({ control, reduceMotion }: { control: MutableRefObject<MapCameraControl>; reduceMotion: boolean }) {
  const { camera } = useThree();
  const currentTarget = useRef(new Vector3(0, 0, 0));
  const target = useRef(new Vector3(0, 0, 0));
  const desired = useRef(new Vector3());

  useFrame((_, delta) => {
    const c = control.current;
    if (c.autoDrift && !reduceMotion) c.yaw += delta * 0.018;
    const pitch = Math.max(-1.1, Math.min(1.1, c.pitch));
    const distance = cameraOrbitDistance(c.distance,camera.far);
    target.current.set(c.target[0], c.target[1], c.target[2]);
    desired.current.set(
      target.current.x + Math.sin(c.yaw) * Math.cos(pitch) * distance,
      target.current.y + Math.sin(pitch) * distance,
      target.current.z + Math.cos(c.yaw) * Math.cos(pitch) * distance,
    );
    const easing = 1 - Math.exp(-delta * (reduceMotion ? 12 : 5.2));
    camera.position.lerp(desired.current, easing);
    currentTarget.current.lerp(target.current, easing);
    camera.lookAt(currentTarget.current);
  });
  return null;
}
