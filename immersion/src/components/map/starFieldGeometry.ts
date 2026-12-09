import {BufferAttribute,BufferGeometry} from 'three';
import {seededUnit} from '@/utils/hash';

// One shared deterministic star field for both renderers. Preserve point
// count and draw-call budget; introduce depth and sparse colour variation.
export function createStarFieldGeometry(count:number,radius:number){
 const positions=new Float32Array(count*3),brightness=new Float32Array(count*3),sizes=new Float32Array(count);
 for(let i=0;i<count;i++){
  const key=String(i*2654435761);
  const u=seededUnit('star-u',key),v=seededUnit('star-v',key);
  const distance=seededUnit('star-r',key),magnitude=seededUnit('star-magnitude',key);
  const r=radius*(.46+.54*distance);
  const light=(.18+.82*Math.pow(magnitude,2.0))*(.8+.2*distance);
  const warmth=seededUnit('star-spectrum',key);
  const tint=warmth<.16?[1,.76,.54]:warmth>.72?[.57,.78,1]:[.93,.88,1];
  sizes[i]=.48+1.65*Math.pow(magnitude,3.4);
  brightness.set(tint.map(channel=>channel*light),i*3);
  const theta=u*Math.PI*2,phi=Math.acos(2*v-1);
  positions.set([r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi),r*Math.sin(phi)*Math.sin(theta)],i*3);
 }
 const result=new BufferGeometry();
 result.setAttribute('position',new BufferAttribute(positions,3));
 result.setAttribute('color',new BufferAttribute(brightness,3));
 result.setAttribute('starSize',new BufferAttribute(sizes,1));
 return result;
}
