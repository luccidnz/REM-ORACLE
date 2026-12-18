import test from 'node:test';import assert from 'node:assert/strict';
import {orbAppearance,orbFamilies} from '../.core-build/src/core/map/orbAppearance.js';
import {astralMesh,ASTRAL_FORM_REVISION} from '../.core-build/src/core/map/astralGeometry.js';
import {astralDust,astralWakePose} from '../.core-build/src/core/map/astralDust.js';

// Project actual triangles into a tiny colour-independent occupancy mask.
// This is a geometry regression test, not a substitute for visual acceptance.
const N=44,extent=2.1,angles=[0,.8,1.6,2.4];
function mask(a,quality,yaw,pitch=.16){
 const m=astralMesh(a,quality),pts=[],r=a.phase*.24+yaw,cy=Math.cos(r),sy=Math.sin(r),cp=Math.cos(pitch),sp=Math.sin(pitch),ct=Math.cos(a.tilt),st=Math.sin(a.tilt);
 for(let i=0;i<m.positions.length;i+=3){
  const [x,y,z]=m.positions.slice(i,i+3),x0=x*ct-y*st,y0=x*st+y*ct;
  const xx=cy*x0+sy*z,zz=-sy*x0+cy*z,yy=cp*y0-sp*zz;
  pts.push([(xx/extent*.5+.5)*N,(yy/extent*.5+.5)*N]);
 }
 const bits=new Uint8Array(N*N),edge=(p,q,x,y)=>(q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0]);
 for(let i=0;i<m.indices.length;i+=3){
  const p=pts[m.indices[i]],q=pts[m.indices[i+1]],r=pts[m.indices[i+2]],area=edge(p,q,...r);
  if(Math.abs(area)<1e-8)continue;
  const x0=Math.max(0,Math.floor(Math.min(p[0],q[0],r[0]))),x1=Math.min(N-1,Math.ceil(Math.max(p[0],q[0],r[0])));
  const y0=Math.max(0,Math.floor(Math.min(p[1],q[1],r[1]))),y1=Math.min(N-1,Math.ceil(Math.max(p[1],q[1],r[1])));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const u=edge(p,q,x+.5,y+.5),v=edge(q,r,x+.5,y+.5),w=edge(r,p,x+.5,y+.5);
   if((area>0&&u>=0&&v>=0&&w>=0)||(area<0&&u<=0&&v<=0&&w<=0))bits[y*N+x]=1;
  }
 }
 return bits;
}
function overlap(a,b){
 let both=0,either=0;
 for(let i=0;i<a.length;i++){both+=a[i]&b[i];either+=a[i]|b[i];}
 return both/Math.max(1,either);
}
const samples=Object.fromEntries(orbFamilies.map(f=>[f,[]]));
for(let i=0;i<1500;i++){const a=orbAppearance('relic-proof-'+i);if(samples[a.family].length<8)samples[a.family].push(a);}

test('living relics preserve high-detail silhouettes when battery geometry is used',()=>{
 assert.equal(ASTRAL_FORM_REVISION,2);
 for(const [family,entries] of Object.entries(samples)){
  assert.equal(entries.length,8);
  for(const a of entries)for(const yaw of angles){
   const high=mask(a,'high',yaw),balanced=mask(a,'balanced',yaw),battery=mask(a,'battery',yaw);
   assert.ok(battery.reduce((sum,v)=>sum+v,0)>=50,'battery form became unreadably thin: '+family);
   assert.ok(overlap(high,battery)>.69,'battery lost the shape of '+family);
   assert.ok(overlap(high,balanced)>.78,'balanced lost the shape of '+family);
  }
 }
});

test('colour-independent family profiles and siblings differ across four viewing angles',()=>{
 const controlled=orbAppearance('one-control-identity');
 for(let i=0;i<orbFamilies.length;i++)for(let j=i+1;j<orbFamilies.length;j++){
  const a={...controlled,family:orbFamilies[i]},b={...controlled,family:orbFamilies[j]};
  const score=angles.reduce((sum,yaw)=>sum+overlap(mask(a,'high',yaw),mask(b,'high',yaw)),0)/angles.length;
  assert.ok(score<.65,'family silhouettes converged: '+a.family+' '+b.family);
 }
 for(const [family,entries] of Object.entries(samples))for(let i=1;i<entries.length;i++){
  const score=angles.reduce((sum,yaw)=>sum+overlap(mask(entries[i-1],'high',yaw),mask(entries[i],'high',yaw)),0)/angles.length;
  assert.ok(score<.86,'sibling silhouettes converged: '+family);
 }
});

test('wake particles follow the actual low-detail sculpture and preserve the world-space pose radius',()=>{
 for(const entries of Object.values(samples))for(const [i,a] of entries.entries()){
  const points=astralDust('fictional-wake-'+i,a,'high'),m=astralMesh(a,'battery');
  for(const p of points){
   let nearest=Infinity;
   for(let j=0;j<m.positions.length;j+=3)nearest=Math.min(nearest,Math.hypot(p.x-m.positions[j],p.y-m.positions[j+1],p.z-m.positions[j+2]));
   assert.ok(nearest<.72,'wake separated from '+a.family+' sculpture');
   const rotated=astralWakePose(p,a);
   assert.ok(Math.abs(Math.hypot(p.x,p.y,p.z)-Math.hypot(rotated.x,rotated.y,rotated.z))<1e-8);
  }
 }
});
