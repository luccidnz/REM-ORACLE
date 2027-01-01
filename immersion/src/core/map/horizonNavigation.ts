import type {ConnectionReason,MapPosition} from '../models.js';
import {connectionColourForReasons} from './renderPolicy.js';

type Dream={id:string;title:string;position:MapPosition};
type Edge={fromDreamId:string;toDreamId:string;score:number;reasons:readonly ConnectionReason[];sharedSymbols:readonly string[]};
export type HorizonRoute={id:string;title:string;position:MapPosition;reason:string;colour:string;score:number};
const finite=(p:MapPosition)=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z);
const reasonLabels:Record<ConnectionReason,string>={'shared-symbol':'Shared symbol','emotion':'Emotional echo','theme':'Shared theme','language':'Language echo','lucid-echo':'Lucid echo'};

// Only actual direct edges in the currently permitted scene can be travelled.
// No inferred associations, synthetic dreams, hidden records or vault writes.
export function horizonRoutes(dreams:readonly Dream[],edges:readonly Edge[],selected:string|null,visited:readonly string[]):HorizonRoute[]{
 if(!selected)return [];
 const byId=new Map(dreams.filter(d=>finite(d.position)).map(d=>[d.id,d]));
 if(!byId.has(selected))return [];
 const seen=new Set(visited),best=new Map<string,HorizonRoute>();
 for(const e of edges){
  const other:string|null=e.fromDreamId===selected?e.toDreamId:e.toDreamId===selected?e.fromDreamId:null;
  if(!other||other===selected||!Number.isFinite(e.score)||e.score<=0)continue;
  const d=byId.get(other);if(!d)continue;
  const symbol=e.reasons.includes('shared-symbol')?e.sharedSymbols.find(s=>typeof s==='string'&&s.trim()):undefined;
  const kind=(['shared-symbol','lucid-echo','theme','emotion','language'] as const).find(r=>e.reasons.includes(r));
  const reason=symbol?'Symbol: '+symbol.trim():kind?reasonLabels[kind]:'Recorded link';
  const candidate={id:d.id,title:d.title,position:d.position,score:Math.min(1,e.score),reason,colour:connectionColourForReasons(e.reasons)};
  const old=best.get(other);
  if(!old||candidate.score>old.score||(candidate.score===old.score&&candidate.reason.localeCompare(old.reason)<0))best.set(other,candidate);
 }
 return [...best.values()].sort((a,b)=>Number(seen.has(a.id))-Number(seen.has(b.id))||b.score-a.score||a.id.localeCompare(b.id)).slice(0,3);
}

export type HorizonBearing={x:number;y:number;arrow:string;direction:string;behind:boolean};
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const arrows=['→','↘','↓','↙','←','↖','↑','↗'] as const;
const names=['Right','Below right','Below','Below left','Left','Above left','Above','Above right'] as const;

// Actual camera-space coordinates: camera is looking down negative Z.
// For a target behind the camera, preserve the real horizontal turn direction
// instead of projecting it backwards through the near plane.
export function horizonBearing(p:MapPosition,width:number,height:number,fov=54):HorizonBearing|null{
 if(!finite(p)||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
 const behind=p.z>=-.08;
 if(behind){const left=p.x<0;return {x:left?0:width,y:height*.5,arrow:left?'↶':'↷',direction:left?'Behind · turn left':'Behind · turn right',behind};}
 const tan=Math.tan(clamp(fov,10,150)*Math.PI/360);
 const nx=p.x/(-p.z*tan*width/height),ny=-p.y/(-p.z*tan);
 const magnitude=Math.hypot(nx,ny);
 const index=(Math.round(Math.atan2(ny,nx)/(Math.PI/4))+8)%8;
 return {x:clamp((nx+1)*width/2,0,width),y:clamp((ny+1)*height/2,0,height),arrow:magnitude<.13?'◎':arrows[index]!,direction:magnitude<.13?'Ahead':names[index]!,behind};
}

export type ProjectedRoute=HorizonRoute&HorizonBearing;
export type PlacedRoute=ProjectedRoute&{left:number;top:number;width:number;height:number};

// Place only a few actual destination markers at the viewport perimeter,
// away from the focal sculpture, controls and one another. Short landscape
// uses a horizontal row rather than covering the entire scene.
export function placeHorizonRoutes(routes:readonly ProjectedRoute[],width:number,height:number,topInset=0,bottomInset=0):PlacedRoute[]{
 if(![width,height,topInset,bottomInset].every(Number.isFinite)||width<150||height<48)return [];
 const left=6,right=width-6,top=clamp(topInset,0,height)+6,bottom=height-clamp(bottomInset,0,height)-6;
 const available=bottom-top,h=46,gap=6;
 if(available<h)return [];
 const w=Math.min(148,Math.floor((right-left-gap)/2));
 const rowCount=Math.min(3,Math.floor((available+gap)/(h+gap)));
 const colCount=Math.min(3,Math.floor((right-left+gap)/(w+gap)));
 if(w<66||rowCount<=0||colCount<=0)return [];
 const slots:{left:number;top:number}[]=[];
 for(let row=0;row<rowCount;row++)for(let col=0;col<colCount;col++){
  // With plentiful room leave the central sculpture untouched.
  if(rowCount===3&&colCount===3&&row===1&&col===1)continue;
  slots.push({left:Math.round(colCount===1?(width-w)/2:left+col*(right-left-w)/(colCount-1)),top:Math.round(rowCount===1?top:top+row*(available-h)/(rowCount-1))});
 }
 const result:PlacedRoute[]=[];
 for(const route of routes.slice(0,3)){
  if(!Number.isFinite(route.x)||!Number.isFinite(route.y)||!slots.length)continue;
  let nearest=0,cost=Infinity;
  for(let i=0;i<slots.length;i++){const slot=slots[i]!,distance=Math.hypot(slot.left+w/2-route.x,slot.top+h/2-route.y);if(distance<cost){nearest=i;cost=distance;}}
  const slot=slots.splice(nearest,1)[0]!;
  result.push({...route,...slot,width:w,height:h});
 }
 return result;
}

// Scene order is separate from genuine links and the reversible visit history.
export function dreamStep<T extends {id:string}>(scene:readonly T[],id:string|null,direction:-1|1){
  if(!scene.length)return null;
  const index=scene.findIndex(d=>d.id===id);
  if(index<0)return scene[direction===1?0:scene.length-1];
  return scene.length===1?null:scene[(index+direction+scene.length)%scene.length];
}

export function immersiveKey(event:{
  key:string;altKey:boolean;ctrlKey:boolean;metaKey:boolean;shiftKey:boolean;
  repeat:boolean;defaultPrevented:boolean;isComposing:boolean;
}){
  if(event.defaultPrevented||event.isComposing||event.repeat||event.altKey||event.ctrlKey||event.metaKey||
     (event.shiftKey&&event.key!=='+'))return null;
  switch(event.key){
    case 'ArrowLeft':return 'previous';
    case 'ArrowRight':return 'next';
    case '+':case '=':return 'in';
    case '-':return 'out';
    case 'Escape':return 'exit';
    default:return null;
  }
}

export type ThreadStop = Pick<HorizonRoute, 'id'|'reason'|'colour'>;

// Plan once per departure. The live exploration history changes on every hop.
// An explicit replay ignores prior sessions, never the stops of this walk.
export function threadRoute(dreams:readonly Dream[], edges:readonly Edge[], start:string, visited:readonly string[]):ThreadStop[]{
 const route:ThreadStop[]=[{id:start,reason:'Departure',colour:'#8DE5DB'}];
 const seen=new Set([...visited,start]);
 let current=start;
 while(route.length<8){
  const choices=horizonRoutes(dreams,edges,current,[...seen]).filter(d=>!seen.has(d.id));
  const last=route[route.length-1]!.reason;
  const best=choices[0];
  if(!best) break;
  // Stay with a recurring motif when two paths are almost equally strong.
  const next=choices.find(c=>c.reason===last&&c.reason!=='Recorded link'&&c.score>=best.score*.9)??best;
  route.push({id:next.id,reason:next.reason,colour:next.colour});
  current=next.id;
  seen.add(current);
 }
 return route.length>1?route:[];
}
