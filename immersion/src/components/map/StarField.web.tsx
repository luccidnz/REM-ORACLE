import {useFrame} from '@react-three/fiber';
import {bindStarField} from './CelestialStarField';
export const StarField=bindStarField(useFrame);
