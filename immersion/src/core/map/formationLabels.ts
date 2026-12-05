export function formationColour(key:string){return ['#74CFD0','#C9A4EF','#E3B77E','#93B6F3'][Array.from(key).reduce((n,ch)=>n+ch.charCodeAt(0),0)%4]!;}
export type LabelPoint={key:string;label:string;x:number;y:number};
export type PlacedLabel=LabelPoint&{width:number;height:number};
export function placeFormationLabels(points:readonly LabelPoint[],width:number,height:number){
 const placed:PlacedLabel[]=[];if(width<128||height<100)return placed;
 for(const p of points){if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>width||p.y<0||p.y>height)continue;
 const w=Math.min(126,width-12),h=44,x=Math.max(6,Math.min(width-w-6,Math.round((p.x-w/2)/2)*2));
 for(const candidate of [p.y-h-12,p.y+14,p.y-h-58]){const y=Math.round(candidate/2)*2;if(y<4||y+h>height-4)continue;if(placed.some(q=>x<q.x+q.width+4&&x+w+4>q.x&&y<q.y+q.height+4&&y+h+4>q.y))continue;placed.push({...p,x,y,width:w,height:h});break;}
 }return placed;
}
