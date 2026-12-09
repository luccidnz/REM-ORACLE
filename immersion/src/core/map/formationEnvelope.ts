type Point={x:number;y:number;z:number};
// A padded axis-aligned ellipsoid follows the spread of a constellation.
// The expansion factor ensures every actual member is inside the envelope.
export function formationEnvelope(points:readonly Point[]){
 const valid=points.filter(p=>[p.x,p.y,p.z].every(Number.isFinite));
 if(valid.length<2)return null;
 const centre=valid.reduce((a,p)=>({x:a.x+p.x/valid.length,y:a.y+p.y/valid.length,z:a.z+p.z/valid.length}),{x:0,y:0,z:0});
 const extent=valid.reduce((a,p)=>({x:Math.max(a.x,Math.abs(p.x-centre.x)),y:Math.max(a.y,Math.abs(p.y-centre.y)),z:Math.max(a.z,Math.abs(p.z-centre.z))}),{x:.5,y:.5,z:.5});
 const expansion=Math.max(1,...valid.map(p=>Math.hypot((p.x-centre.x)/extent.x,(p.y-centre.y)/extent.y,(p.z-centre.z)/extent.z)));
 const scale:[number,number,number]=[extent.x*expansion+.95,extent.y*expansion+.95,extent.z*expansion+.95];
 return {centre,scale};
}
