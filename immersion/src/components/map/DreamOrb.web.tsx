import { useFrame } from '@react-three/fiber';
import { bindDreamOrb } from './OrbSculpture';

export const DreamOrb = bindDreamOrb(useFrame);
