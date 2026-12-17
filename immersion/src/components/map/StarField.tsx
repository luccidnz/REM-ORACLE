import {useFrame} from '@react-three/fiber/native';
import {bindStarField} from './CelestialStarField';
export const StarField=bindStarField(useFrame);
