export const MATERIALS=['original','crystal','ethereal','ember'] as const;
export type UniverseMaterial=typeof MATERIALS[number];
export const VOLUMES=[.02,.06,.16,.28] as const;
export const VOLUME_LABELS=['Near silent','Whisper','Soft','Full'] as const;
export const SOUNDSCAPES=['tidal-veil','mist-forest','astral-current'] as const;
export type Soundscape=typeof SOUNDSCAPES[number];
export const SOUNDSCAPE_INFO:Record<Soundscape,{label:string;description:string}>={
 'tidal-veil':{label:'Tidal Veil',description:'Four rolling ocean swells, foam and quiet troughs.'},
 'mist-forest':{label:'Mist Forest',description:'Scattered soft rain droplets and moving forest air.'},
 'astral-current':{label:'Astral Current',description:'Deep unpitched bass breaths, soft dust trails and long quiet spaces.'},
};
export const ambienceGain=(volume:number)=>Math.max(0,Math.min(.22,Number.isFinite(volume)?volume*.78:0));
export type UniversePreferences={material:UniverseMaterial;volume:number;waves:boolean;drift:boolean;soundscape:Soundscape};
export const DEFAULT_UNIVERSE:UniversePreferences={material:'original',volume:.16,waves:true,drift:true,soundscape:'tidal-veil'};
export function parseUniversePreferences(raw:string|null):UniversePreferences {
  try {
    const v=JSON.parse(raw??'null');
    if(!v||typeof v!=='object')return {...DEFAULT_UNIVERSE};
    return {
      material:MATERIALS.includes(v.material)?v.material:DEFAULT_UNIVERSE.material,
      volume:VOLUMES.includes(v.volume)?v.volume:DEFAULT_UNIVERSE.volume,
      soundscape:SOUNDSCAPES.includes(v.soundscape)?v.soundscape:DEFAULT_UNIVERSE.soundscape,
      waves:typeof v.waves==='boolean'?v.waves:true,drift:typeof v.drift==='boolean'?v.drift:true
    };
  }catch{return {...DEFAULT_UNIVERSE};}
}

// Bounded smooth gain envelope. Silence is immediate on mute or navigation;
// only startup uses the fade, so no old player can continue under a new sound.
export function ambienceEnvelope(volume:number,progress:number){const t=Number.isFinite(progress)?Math.max(0,Math.min(1,progress)):0;return ambienceGain(volume)*t*t*(3-2*t);}
