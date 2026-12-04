import { useFrame } from '@react-three/fiber/native';
import { bindDreamOrb } from './OrbSculpture';

export const DreamOrb = bindDreamOrb(useFrame);
