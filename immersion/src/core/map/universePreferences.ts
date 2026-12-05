export const MATERIALS=['original','crystal','ethereal','ember'] as const;
export type UniverseMaterial=typeof MATERIALS[number];
export const VOLUMES=[.06,.16,.28] as const;
export type UniversePreferences={material:UniverseMaterial;volume:number;waves:boolean;drift:boolean};
export const DEFAULT_UNIVERSE:UniversePreferences={material:'original',volume:.16,waves:true,drift:true};
export function parseUniversePreferences(raw:string|null):UniversePreferences {
  try {
    const v=JSON.parse(raw??'null');
    if(!v||typeof v!=='object')return {...DEFAULT_UNIVERSE};
    return {
      material:MATERIALS.includes(v.material)?v.material:DEFAULT_UNIVERSE.material,
      volume:VOLUMES.includes(v.volume)?v.volume:DEFAULT_UNIVERSE.volume,
      waves:typeof v.waves==='boolean'?v.waves:true,drift:typeof v.drift==='boolean'?v.drift:true
    };
  }catch{return {...DEFAULT_UNIVERSE};}
}
