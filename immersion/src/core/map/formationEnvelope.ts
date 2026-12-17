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

type FormationGroup={key:string;ids:readonly string[]};
type FormationNode={id:string;position:Point};
// Build both layers from the same eligible members. No duplicate records,
// phantom branches, or changes to the stored dream coordinates.
export function formationRenderPlan(dreams:readonly FormationNode[],groups:readonly FormationGroup[],focused:string|null,quality:'high'|'balanced'|'battery'){
 const byId=new Map(dreams.filter(d=>[d.position.x,d.position.y,d.position.z].every(Number.isFinite)).map(d=>[d.id,d.position]));
 const seen=new Set<string>();
 const fields:{key:string;centre:Point;scale:[number,number,number];strength:number;phase:number}[]=[];
 const branches:{key:string;from:Point;to:Point}[]=[];
 for(const group of groups){
  if(seen.has(group.key))continue;seen.add(group.key);
  const points=[...new Set(group.ids)].map(id=>byId.get(id)).filter((p):p is Point=>p!==undefined);
  const envelope=formationEnvelope(points);if(!envelope)continue;
  let seed=2166136261;
  for(let i=0;i<group.key.length;i++)seed=Math.imul(seed^group.key.charCodeAt(i),16777619);
  if(quality!=='battery'||group.key===focused)fields.push({key:group.key,...envelope,strength:focused&&focused!==group.key?.045:.13,phase:(seed>>>0)/4294967296*Math.PI*2});
  const distance=(a:Point,b:Point)=>(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2;
  const used=new Set<number>([0]),nearest=points.map((p,i)=>i===0?Infinity:distance(points[0]!,p)),parent=points.map(()=>0);
  while(used.size<points.length){
   let next=-1,best=Infinity;
   nearest.forEach((d,i)=>{if(!used.has(i)&&d<best){next=i;best=d;}});
   if(next<0)break;
   const from=points[parent[next]!]!,to=points[next]!;
   branches.push({key:group.key,from,to});used.add(next);
   points.forEach((p,i)=>{if(used.has(i))return;const d=distance(to,p);if(d<nearest[i]!){nearest[i]=d;parent[i]=next;}});
  }
 }
 return {fields,branches};
}
