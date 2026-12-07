type DatedDream={id:string;dreamDate:string;createdAt:string};
const DAY=86400000;
export function dateValue(s:string){const time=Date.parse(s);return /^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===s?time:null;}
export function riverOfTime<T extends DatedDream>(dreams:readonly T[]){
 const sorted=[...new Map(dreams.map(d=>[d.id,d])).values()].sort((a,b)=>{const av=dateValue(a.dreamDate),bv=dateValue(b.dreamDate);return (av??Infinity)-(bv??Infinity)||a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id);});
 const groups:{date:string;gap:number|null;dreams:T[]}[]=[];let previous:number|null=null;
 for(const d of sorted){const day=dateValue(d.dreamDate),date=day===null?'Unknown date':d.dreamDate;const last=groups.at(-1);if(last?.date===date){last.dreams.push(d);continue;}groups.push({date,gap:previous!==null&&day!==null?Math.round((day-previous)/DAY):null,dreams:[d]});previous=day;}
 return groups;
}
export function dreamsSince<T extends DatedDream>(dreams:readonly T[],days:number|null,today:string){
 if(days===null)return dreams.slice();const anchor=dateValue(today);if(anchor===null||!Number.isFinite(days)||days<=0)return [];
 return dreams.filter(d=>{const day=dateValue(d.dreamDate);return day!==null&&day<=anchor&&day>=anchor-(Math.floor(days)-1)*DAY;});
}

// A missing/invalid calendar day is never assigned a synthetic date.
export function compareCalendarDays(a:string,b:string){const av=dateValue(a),bv=dateValue(b);return av===null?bv===null?0:1:bv===null?-1:av-bv;}
