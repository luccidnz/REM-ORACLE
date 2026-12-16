// Offline QA only. Averaged Hann-windowed FFT energy detects a persistent
// narrow peak in an otherwise broad sound. This is NOT a hearing-safety test.
export function narrowbandMetric(sample,rate,length){
 const size=4096,frames=24,power=new Float64Array(size/2+1);
 if(length<size||!Number.isFinite(rate)||rate<=0)throw Error('Invalid spectrum input');
 let accepted=0;
 for(let frame=0;frame<frames;frame++){
  const offset=Math.floor((length-size)*frame/(frames-1));
  const re=new Float64Array(size),im=new Float64Array(size);
  let energy=0;
  for(let i=0;i<size;i++){const v=sample(offset+i);if(!Number.isFinite(v))throw Error('Invalid PCM');re[i]=v*(.5-.5*Math.cos(2*Math.PI*i/(size-1)));energy+=re[i]*re[i];}
  if(energy<size*1e-8)continue;
  // In-place radix-2 FFT.
  for(let i=1,j=0;i<size;i++){let bit=size>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){const v=re[i];re[i]=re[j];re[j]=v;}}
  for(let span=2;span<=size;span*=2){const angle=-2*Math.PI/span;for(let start=0;start<size;start+=span){for(let j=0;j<span/2;j++){const a=start+j,b=a+span/2,c=Math.cos(angle*j),s=Math.sin(angle*j),x=re[b]*c-im[b]*s,y=re[b]*s+im[b]*c;re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y;}}}
  let total=0;for(let k=1;k<power.length;k++)total+=re[k]**2+im[k]**2;
  if(total<=0)continue;
  for(let k=1;k<power.length;k++)power[k]+=(re[k]**2+im[k]**2)/total;
  accepted++;
 }
 if(!accepted)return {share:0,hz:0,frames:0};
 let share=0,hz=0;
 // Five adjacent FFT bins, about 29 Hz at the project's 24 kHz sample rate.
 for(let k=Math.max(3,Math.ceil(250*size/rate));k<=Math.min(power.length-3,Math.floor(6000*size/rate));k++){
  const p=(power[k-2]+power[k-1]+power[k]+power[k+1]+power[k+2])/accepted;
  if(p>share){share=p;hz=k*rate/size;}
 }
 return {share,hz,frames:accepted};
}
export function verifySpectrumDetector(){
 const rate=24000,length=rate*2;
 const tone=narrowbandMetric(i=>.1*Math.sin(2*Math.PI*1200*i/rate),rate,length);
 let x=117;const noise=Float32Array.from({length},()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return ((x>>>0)/2147483648-1)*.1;});
 const broad=narrowbandMetric(i=>noise[i],rate,length);
 if(tone.share<.90||broad.share>.04)throw Error('Spectrum detector self-test failed: '+JSON.stringify({tone,broad}));
}
