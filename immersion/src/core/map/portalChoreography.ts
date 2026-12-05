import {orbAppearance,type OrbFamily} from './orbAppearance.js';
import {orbStripCount,sampleOrbStrip} from './orbForm.js';
const choreography:Record<OrbFamily,{label:string;scale:number;rotate:number;spread:number;duration:number}>={
 veil:{label:'Unfolding the veil',scale:2.8,rotate:-18,spread:1.28,duration:1120},
 helix:{label:'Unwinding the helix',scale:2.35,rotate:88,spread:.92,duration:1150},
 calyx:{label:'Opening the calyx',scale:2.65,rotate:9,spread:1.35,duration:1200},
 rift:{label:'Crossing the rift',scale:3.05,rotate:-28,spread:1.52,duration:1080},
 drift:{label:'Following the drift',scale:2.5,rotate:28,spread:1.12,duration:1170},
};
export function portalChoreography(id:string){
 const appearance=orbAppearance(id);
 const segments:{x:number;y:number;length:number;angle:number;edge:boolean}[]=[];
 for(let strip=0;strip<orbStripCount(appearance);strip++){
  for(const across of [-.84,.84,0]){
   let last=sampleOrbStrip(appearance,strip,0,across);
   for(let i=1;i<=10;i++){
    const point=sampleOrbStrip(appearance,strip,i/10,across);
    const dx=point[0]-last[0],dy=point[1]-last[1];
    segments.push({x:(point[0]+last[0])/2,y:-(point[1]+last[1])/2,length:Math.hypot(dx,dy),angle:Math.atan2(-dy,dx)*180/Math.PI,edge:across!==0});
    last=point;
   }
  }
 }
 return {...choreography[appearance.family],appearance,segments};
}
