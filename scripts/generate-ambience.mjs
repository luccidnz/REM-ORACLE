// Original deterministic stereo sound design. No pitched oscillators, samples
// or third-party licences. Circular, non-resonant filtering and slow envelopes.
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const rate=24000,seconds=36,N=rate*seconds,TAU=2*Math.PI;
const profiles=[
 {name:'tidal-veil',seed:231,low:105,mid:340,high:720,weight:[.35,.48,.17],swells:3},
 {name:'mist-forest',seed:927,low:145,mid:440,high:880,weight:[.27,.50,.23],swells:2},
 {name:'astral-current',seed:1837,low:88,mid:245,high:570,weight:[.52,.38,.10],swells:1},
];
function noise(seed){let state=seed>>>0;const a=new Float32Array(N);for(let i=0;i<N;i++){state^=state<<13;state^=state>>>17;state^=state<<5;a[i]=(state>>>0)/2147483648-1;}return a;}
function lowpass(input,hz){const a=1-Math.exp(-TAU*hz/rate),out=new Float32Array(N);let v=0;for(let j=0;j<2;j++)for(let i=0;i<N;i++){v+=a*(input[i]-v);if(j===1)out[i]=v;}return out;}
function band(input,lo,hi){const slow=lowpass(input,lo),ac=new Float32Array(N);for(let i=0;i<N;i++)ac[i]=input[i]-slow[i];return lowpass(lowpass(lowpass(ac,hi),hi),hi);}
function rms(a){let s=0;for(const x of a)s+=x*x;return Math.sqrt(s/a.length);}
function texture(seed,p){
 const n=noise(seed),layers=[band(n,36,p.low),band(n,95,p.mid),band(n,260,p.high)],normal=layers.map(rms),result=new Float32Array(N);
 for(let i=0;i<N;i++){const phase=TAU*i/N,slow=.78+.16*Math.sin(phase*p.swells+.7)+.06*Math.sin(phase*5+1.3),breath=.77+.23*Math.sin(phase*(p.swells+2)+1.8);result[i]=slow*(p.weight[0]*layers[0][i]/normal[0]+p.weight[1]*layers[1][i]/normal[1]+p.weight[2]*breath*layers[2][i]/normal[2]);}
 return result;
}
function generate(p){
 const centre=texture(p.seed,p),side=texture(p.seed+153,p),left=new Float32Array(N),right=new Float32Array(N);
 let sumL=0,sumR=0;
 for(let i=0;i<N;i++){const phase=TAU*i/N,width=.19+.08*Math.sin(phase+1.2);left[i]=centre[i]+width*side[i];right[i]=centre[i]-width*side[i];sumL+=left[i];sumR+=right[i];}
 let peak=0,energy=0;
 for(let i=0;i<N;i++){left[i]-=sumL/N;right[i]-=sumR/N;peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));energy+=left[i]**2+right[i]**2;}
 const gain=Math.min(.16/Math.sqrt(energy/(2*N)),.68/peak);
 const b=Buffer.alloc(44+N*4);
 b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(N*4,40);
 let jump=0,maxStep=0,diffEnergy=0;
 for(let i=0;i<N;i++){
  b.writeInt16LE(Math.round(left[i]*gain*32767),44+i*4);b.writeInt16LE(Math.round(right[i]*gain*32767),46+i*4);
  const j=(i+1)%N,dl=left[j]-left[i],dr=right[j]-right[i],step=Math.max(Math.abs(dl),Math.abs(dr))*gain;
  maxStep=Math.max(maxStep,step);diffEnergy+=dl*dl+dr*dr;if(i===N-1)jump=step;
 }
 const spectralProxy=Math.sqrt(diffEnergy/energy);
 if(peak*gain>.681||jump>Math.max(.04,maxStep)||spectralProxy>.18)throw Error('Audio QA failed: '+p.name+' '+jump+' '+spectralProxy);
 console.log(p.name+': peak '+(peak*gain).toFixed(3)+', RMS '+(Math.sqrt(energy/(2*N))*gain).toFixed(3)+', loop step '+jump.toFixed(5)+', maximum adjacent step '+maxStep.toFixed(5)+', derivative/RMS '+spectralProxy.toFixed(4)+', duration '+seconds+'s');
 return b;
}
const dir=process.argv[2];if(!dir)throw Error('Specify audio output directory');
mkdirSync(dir,{recursive:true});
for(const p of profiles)writeFileSync(join(dir,p.name+'.wav'),generate(p));
