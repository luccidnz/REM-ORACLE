import { hashString } from '../../utils/hash.js';

// These pairs are indexed by saved dream ID. Keep their order stable so an
// existing orb keeps its colours across edits, backups and oracle revisions.
export const orbPalette = [
  ['#8E5BD9', '#E6AEFF'],
  ['#CE4494', '#FFB6DD'],
  ['#D25154', '#FFD8AC'],
  ['#D57936', '#FFE7A5'],
  ['#BB9536', '#FFF6B4'],
  ['#78A74F', '#E2FFC4'],
  ['#3CA779', '#B7FFDC'],
  ['#209CA5', '#ACFFFF'],
  ['#377EB7', '#AEECFF'],
  ['#5866C5', '#C9CBFF'],
  ['#A45F9B', '#FFCEE8'],
  ['#768AA9', '#E4F5FF'],
] as const;


// Names are aligned with the original palette indices. No palette colours or
// ID hashing change; these describe a visual identity, not a dream symbol.
export const orbPaletteNames=[
 ['violet','Amethyst violet'],['rose','Astral rose'],['red','Ember red'],
 ['copper','Copper flame'],['gold','Solar gold'],['olive','Peridot green'],
 ['jade','Jade green'],['teal','Ocean teal'],['blue','Glacial blue'],
 ['indigo','Midnight indigo'],['mauve','Mystic mauve'],['silver','Lunar silver'],
] as const;
export type OrbColour=typeof orbPaletteNames[number][0];
export function orbColourName(index:number){return orbPaletteNames[index]?.[1]??'Unknown colour';}

export const orbFamilies = ['veil', 'helix', 'calyx', 'rift', 'drift'] as const;
export type OrbFamily = typeof orbFamilies[number];
export const orbFamilyLabels:Record<OrbFamily,string>={veil:'Interference veil',helix:'Braided helix',calyx:'Mineral calyx',rift:'Fractured rift',drift:'Ink drift'};

export function orbAppearance(id: string) {
  const bits = hashString(id);
  const paletteIndex = (bits >>> 16) % orbPalette.length;
  const [primary, glow] = orbPalette[paletteIndex]!;
  const familySeed = hashString(id + '/form');
  const accent = ['#6BF0E1', '#C2A5FF', '#FFB086', '#B1D9FF'][(familySeed >>> 16) % 4]!;
  return {
    family: orbFamilies[familySeed % orbFamilies.length]!,
    primary, glow, accent, paletteIndex,
    phase: ((bits & 255) / 256) * Math.PI * 2,
    tilt: (((bits >>> 24) / 255) - 0.5) * 0.87,
    stretch: 0.86 + ((familySeed >>> 8) & 255) / 750,
    spread: 0.85 + ((bits >>> 8) & 255) / 715,
  };
}

export type OrbAppearance = ReturnType<typeof orbAppearance>;

 // Motion is an identity property of the family rather than a shared spin.
 // Keep amplitude small and freeze all time-dependent motion for accessibility.
export function astralMotion(a:OrbAppearance,time:number,reduced:boolean){
 const t=reduced||!Number.isFinite(time)?0:time;
 const p=a.phase;
 if(reduced)return {yaw:p*.24,bob:0,pitch:.11,roll:.18*Math.sin(p)};
 const active=1;
 const profiles={
  veil:[.026,.16,.24,.045,.33],
  helix:[.072,.08,.17,.026,.51],
  calyx:[.018,.045,.12,.018,.23],
  rift:[.035,.10,.13,.031,.37],
  drift:[.042,.19,.29,.052,.29]
 } as const;
 const [spin,rock,sway,bob,rate]=profiles[a.family];
 return {yaw:p*.24+t*spin,bob:active*bob*Math.sin(t*rate+p),pitch:.11+active*rock*Math.sin(t*rate+p),roll:.18*Math.sin(p)+active*sway*Math.sin(t*rate*.73+p)};
}
