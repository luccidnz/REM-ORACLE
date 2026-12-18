import {BufferAttribute,BufferGeometry} from 'three';
import {seededUnit} from '@/utils/hash';

// One shared deterministic star field for both renderers. Preserve point
// count and draw-call budget; introduce depth and sparse colour variation.
export function createStarFieldGeometry(count:number,radius:number){
 const positions=new Float32Array(count*3),brightness=new Float32Array(count*3),sizes=new Float32Array(count),layers=new Float32Array(count);
 for(let i=0;i<count;i++){
  const key=String(i*2654435761);
  const u=seededUnit('star-u',key),v=seededUnit('star-v',key);
  const distance=seededUnit('star-r',key),magnitude=seededUnit('star-magnitude',key);
  const r=radius*(.46+.54*distance);
  const light=(.20+.80*Math.pow(magnitude,2.0))*(.76+.24*distance);
  const warmth=seededUnit('star-spectrum',key);
  const tint=warmth<.16?[1,.76,.54]:warmth>.72?[.57,.78,1]:[.93,.88,1];
  sizes[i]=.50+1.85*Math.pow(magnitude,4.1);
  brightness.set(tint.map(channel=>channel*light),i*3);
  // Stable minority of points is spatial dust rather than infinite sky.
  // Keep the original position/spectrum sequence for every existing star.
  layers[i]=seededUnit('star-spatial-layer',key)<.14?1:0;
  const theta=u*Math.PI*2;
  // A sparse tilted galactic band, interspersed with a uniform deep field.
  // Same number of points; brighter stars remain rare rather than noisy.
  const band=seededUnit('star-band',key)<.28;
  const y=band?(v*2-1)*.24:v*2-1;
  const radial=Math.sqrt(Math.max(0,1-y*y));
  const x=radial*Math.cos(theta),z=radial*Math.sin(theta);
  const tilt=.29;
  positions.set([r*(x*Math.cos(tilt)+y*Math.sin(tilt)),r*(y*Math.cos(tilt)-x*Math.sin(tilt)),r*z],i*3);
 }
 const result=new BufferGeometry();
 result.setAttribute('position',new BufferAttribute(positions,3));
 result.setAttribute('color',new BufferAttribute(brightness,3));
 result.setAttribute('starSize',new BufferAttribute(sizes,1));
 result.setAttribute('starLayer',new BufferAttribute(layers,1));
 return result;
}
