import test from 'node:test';import assert from 'node:assert/strict';import {inflateSync} from 'node:zlib';
import {orbAppearance,orbFamilies} from '../.core-build/src/core/map/orbAppearance.js';
import {astralMiniature,miniaturePngUri,miniatureResolution,rasterAstralMiniature} from '../.core-build/src/core/map/astralMiniature.js';
function decode(uri){
 assert.ok(uri.startsWith('data:image/png;base64,'));
 const png=Buffer.from(uri.split(',')[1],'base64');assert.deepEqual([...png.subarray(0,8)],[137,80,78,71,13,10,26,10]);
 let width=0,height=0,idat=[];
 for(let at=8;at<png.length;){
  const len=png.readUInt32BE(at),tag=png.toString('ascii',at+4,at+8),data=png.subarray(at+8,at+8+len);
  let crc=0xffffffff;for(const b of png.subarray(at+4,at+8+len)){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  assert.equal((crc^0xffffffff)>>>0,png.readUInt32BE(at+8+len),'PNG CRC');
  if(tag==='IHDR'){width=data.readUInt32BE(0);height=data.readUInt32BE(4);assert.equal(data[8],8);assert.equal(data[9],6);}
  if(tag==='IDAT')idat.push(data);
  at+=12+len;
 }
 const raw=inflateSync(Buffer.concat(idat));assert.equal(raw.length,height*(1+width*4));
 const rgba=[];for(let row=0;row<height;row++){assert.equal(raw[row*(width*4+1)],0);rgba.push(...raw.subarray(row*(width*4+1)+1,(row+1)*(width*4+1)));}
 return {width,height,rgba};
}
test('actual mesh miniatures encode valid transparent PNGs at three bounded resolutions',()=>{
 const seen=new Set();
 for(let i=0;i<100;i++){
  const a=orbAppearance('miniature-proof-'+i);seen.add(a.family);
  for(const size of [36,64,96]){
   const uri=miniaturePngUri(a,size),decoded=decode(uri),image=rasterAstralMiniature(a,size),n=miniatureResolution(size);
   assert.equal(decoded.width,n);assert.equal(decoded.height,n);assert.deepEqual(decoded.rgba,[...image.rgba]);
   const visible=decoded.rgba.filter((v,i)=>i%4===3&&v>0).length;
   assert.ok(visible>=n*n*.035&&visible<n*n*.80,'miniature must retain both silhouette and transparent space: '+a.family);
   assert.equal(astralMiniature(a,size),uri);
  }
 }
 assert.equal(seen.size,orbFamilies.length);
});
test('identity-specific miniature data is deterministic without accessing a dream narrative',()=>{
 const images=new Set();
 for(let i=0;i<80;i++){
  const a=orbAppearance('fictional-journal-'+i);images.add(astralMiniature(a,48));
  assert.equal(astralMiniature(a,48),astralMiniature(a,49),'same bounded resolution');
 }
 assert.equal(images.size,80);
});
