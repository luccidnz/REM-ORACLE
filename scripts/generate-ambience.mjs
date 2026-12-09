// Original sound design, deterministic and regenerated at assembly.
// Three independent compositions, not EQ variants of one shared noise bed.
// All audio is local. No high pitched drones, bells, samples or external licences.
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const rate=24000,seconds=36,N=rate*seconds,TAU=2*Math.PI;
function noise(seed){let x=seed>>>0;const a=new Float32Array(N);for(let i=0;i<N;i++){x^=x<<13;x^=x>>>17;x^=x<<5;a[i]=(x>>>0)/2147483648-1;}return a;}
function low(input,hz){const k=1-Math.exp(-TAU*hz/rate),a=new Float32Array(N);let y=0;for(let j=0;j<2;j++)for(let i=0;i<N;i++){y+=k*(input[i]-y);if(j===1)a[i]=y;}return a;}
function band(seed,lo,hi){const n=noise(seed),dc=low(n,lo);for(let i=0;i<N;i++)n[i]-=dc[i];const a=low(low(low(n,hi),hi),hi);let e=0;for(const x of a)e+=x*x;const g=Math.sqrt(N/e);for(let i=0;i<N;i++)a[i]*=g;return a;}
function envelope(t,start,length,attack=.35){const x=((t-start+seconds)%seconds)/length;if(x>=1)return 0;const a=Math.min(1,x/attack),r=Math.min(1,(1-x)/(1-attack));const v=Math.min(a,r);return v*v*(3-2*v);}
function stereo(){return [new Float32Array(N),new Float32Array(N)];}
function tidal(){
 const [l,r]=stereo(),deep=band(231,34,140),surf=band(335,120,940),foam=band(441,360,1350),wide=band(543,180,850);
 // Four asymmetric breakers with real quiet troughs and receding foam.
 const waves=[[.3,8.1,.72],[9.7,6.9,1],[18.1,9.1,.86],[28.8,7.0,.94]];
 for(let i=0;i<N;i++){const t=i/rate;let crest=0,tail=0;for(const [s,d,g] of waves){crest+=g*envelope(t,s,d,.27);tail+=g*envelope(t,s+1.2,d*.84,.17);}
 const wash=.55+.45*Math.sin(TAU*t/seconds*3+.8);const body=.065*deep[i]+crest*(.32*deep[i]+.58*surf[i])+.26*tail*foam[i];const side=(.10+.10*wash)*crest*wide[i];l[i]=body+side;r[i]=body-side;}
 return [l,r];
}
function forest(){
 const [l,r]=stereo(),wind=band(927,80,370),leaves=band(1033,300,1100),drops=band(1129,190,1100),other=band(1281,210,1000);
 // Slow moving wind beneath small, unpitched rain/leaf droplets. Each droplet
 // has its own location and rounded attack; no repeating metronome.
 let state=2887;const random=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
 const events=[];let t=.2;while(t<seconds){events.push([t,.045+random()*.14,.20+random()*.42,random()*1.8-.9]);t+=.09+random()*.48;}
 const dl=new Float32Array(N),dr=new Float32Array(N);
 for(const [s,d,g,pan] of events){const count=Math.round(d*rate);for(let k=0;k<count;k++){const i=(Math.round(s*rate)+k)%N;const x=k/count,attack=Math.min(1,x/.16),release=Math.min(1,(1-x)/.24);const smooth=(.5-.5*Math.cos(Math.PI*attack))*(.5-.5*Math.cos(Math.PI*release))*Math.exp(-3*x);const v=drops[i]*smooth*g;dl[i]+=v*(.65-.35*pan);dr[i]+=v*(.65+.35*pan);}}
 for(let i=0;i<N;i++){const t=i/rate,p=TAU*t/seconds,gust=.28+.24*Math.sin(p*2+1.3)+.11*Math.sin(p*5);const shower=.62+.38*Math.sin(p*2-.9);const bed=(.065+.095*shower)*wind[i]+Math.max(.08,gust)*.24*leaves[i];l[i]=bed+shower*(.07*other[i]+dl[i]);r[i]=bed+shower*(-.07*other[i]+dr[i]);}
 return [l,r];
}
function astral(){
 const [l,r]=stereo(),air=band(1837,35,170),shadow=band(1991,64,310),side=band(2027,75,290);
 // Gentle low-register harmonic clouds, with distinct chords separated by
 // silence. No continuous fixed note, high pitched oscillator or sharp attack.
 const chords=[{s:0,d:10.5,notes:[65.406,98.0,130.813]},{s:12,d:10,notes:[55,82.407,110]},{s:24,d:10.5,notes:[58.27,87.307,116.54]}];
 for(let i=0;i<N;i++){const t=i/rate,p=TAU*t/seconds;let centre=0,spread=0,shape=0;
 for(const c of chords){const e=envelope(t,c.s,c.d,.48);if(e===0)continue;shape+=e;const x=(t-c.s+seconds)%seconds;for(let j=0;j<c.notes.length;j++){const f=c.notes[j];const phase=TAU*f*x+.25*Math.sin(TAU*x*.19+j);const v=Math.sin(phase)*.86+Math.sin(phase*2+.7)*.14;centre+=e*v*(.18/(1+j*.3));spread+=e*.065*Math.sin(phase+1.1+j);}}
 const bed=(.035+.065*shape)*air[i]+shape*.105*shadow[i];const width=(.025+.035*shape)*side[i]+spread*(.72+.18*Math.sin(p));l[i]=bed+centre+width;r[i]=bed+centre-width;}
 return [l,r];
}
// Smooth only the short loop boundary, rather than reducing the gain of an
// entire composition because two random samples happen to disagree.
function smoothBoundary(channel){
 const samples=Math.round(rate*.08);
 const midpoint=(channel[0]+channel[N-1])*.5;
 const left=midpoint-channel[0],right=midpoint-channel[N-1];
 for(let i=0;i<samples;i++){const w=.5+.5*Math.cos(Math.PI*i/samples);channel[i]+=left*w;channel[N-1-i]+=right*w;}
}
function encode(name,[l,r]){
 smoothBoundary(l);smoothBoundary(r);
 let ml=0,mr=0;for(let i=0;i<N;i++){ml+=l[i];mr+=r[i];}let energy=0,peak=0;for(let i=0;i<N;i++){l[i]-=ml/N;r[i]-=mr/N;peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));energy+=l[i]**2+r[i]**2;}
 // Bound abrupt changes as well as peak level. Keep the new arrangements
 // intact without allowing individual droplets to become clicks.
 let rawStep=0;for(let i=0;i<N;i++){const j=(i+1)%N;rawStep=Math.max(rawStep,Math.abs(l[j]-l[i]),Math.abs(r[j]-r[i]));}
 const rawSeam=Math.max(Math.abs(l[0]-l[N-1]),Math.abs(r[0]-r[N-1]));
 const gain=Math.min(.125/Math.sqrt(energy/(2*N)),.64/peak,.115/Math.max(rawStep,1e-9),.025/Math.max(rawSeam,1e-9));
 const b=Buffer.alloc(44+N*4);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(N*4,40);
 let seam=0,step=0,diff=0,blockEnergy=0,minRms=Infinity,maxRms=0;for(let i=0;i<N;i++){b.writeInt16LE(Math.round(l[i]*gain*32767),44+i*4);b.writeInt16LE(Math.round(r[i]*gain*32767),46+i*4);const j=(i+1)%N,dl=l[j]-l[i],dr=r[j]-r[i],d=Math.max(Math.abs(dl),Math.abs(dr))*gain;step=Math.max(step,d);diff+=dl*dl+dr*dr;if(i===N-1)seam=d;blockEnergy+=l[i]**2+r[i]**2;if((i+1)%rate===0){const rms=Math.sqrt(blockEnergy/(2*rate))*gain;minRms=Math.min(minRms,rms);maxRms=Math.max(maxRms,rms);blockEnergy=0;}}
 const derivative=Math.sqrt(diff/energy);
 if(!Number.isFinite(minRms)||maxRms<.012||maxRms/minRms<1.35)throw Error('Audio lacks usable dynamic contrast: '+name+'; 1s RMS '+minRms.toFixed(4)+'–'+maxRms.toFixed(4));
 if(peak*gain>.641||seam>.035||step>.14||derivative>.25)throw Error('Audio QA '+name+': '+[peak*gain,seam,step,derivative]);
 console.log(name+': peak '+(peak*gain).toFixed(3)+', RMS '+(Math.sqrt(energy/(2*N))*gain).toFixed(3)+', seam '+seam.toFixed(5)+', max step '+step.toFixed(5)+', derivative '+derivative.toFixed(4)+', 1s RMS range '+minRms.toFixed(3)+'–'+maxRms.toFixed(3));
 return b;
}
const dir=process.argv[2];if(!dir)throw Error('Specify audio output directory');mkdirSync(dir,{recursive:true});
for(const [name,make] of [['tidal-veil',tidal],['mist-forest',forest],['astral-current',astral]])writeFileSync(join(dir,name+'.wav'),encode(name,make()));
