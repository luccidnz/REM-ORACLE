import type { OrbAppearance, OrbFamily } from './orbAppearance.js';

type Point = [number, number, number];
type Leaf = [Point, Point, Point, Point, number];

// A four-point spatial spine and the maximum half-width of its folded membrane.
// Paths cross at different depths so every family has its own open silhouette.
const forms: Record<OrbFamily, Leaf[]> = {
  veil: [
    [[-.04,-.55,.12],[-.48,.13,.52],[-1.23,.22,-.18],[-1.47,1.02,-.39],.31],
    [[-.05,-.48,.06],[.52,.59,.3],[.99,.27,-.48],[1.42,.64,-.1],.43],
    [[-.02,-.39,.33],[-.22,-.82,.18],[.26,-1.03,-.08],[.54,-1.17,-.25],.15],
    [[-.44,.06,-.13],[-.21,.52,.29],[.12,.65,.22],[.43,.87,-.13],.12],
  ],
  helix: [
    [[-.23,-1.39,.1],[1.80,-.40,-.62],[-1.27,.11,.58],[.12,1.39,.07],.29],
    [[-.23,-1.39,-.05],[-1.51,-.22,.58],[1.21,.21,-.65],[.12,1.39,-.11],.22],
    [[-.03,-.89,-.1],[-.2,-.22,.27],[.28,.38,.28],[.24,.83,-.03],.075],
  ],
  calyx: [
    [[-.17,-1.12,.12],[-.85,-.43,.51],[-1.15,.05,-.43],[-.76,.93,-.31],.29],
    [[-.17,-1.12,.01],[.44,-.54,-.64],[1.16,-.06,.26],[1.1,1.17,.09],.32],
    [[-.10,-.95,-.19],[.25,-.39,.51],[-.43,.35,.4],[.22,1.30,-.16],.20],
    [[-.18,-1.11,.1],[-.32,-1.21,.07],[-.46,-1.32,.09],[-.65,-1.34,-.12],.07],
  ],
  rift: [
    [[-.96,-.77,-.08],[-1.03,.83,.31],[-.63,1.03,.44],[.92,.76,-.22],.33],
    [[1.06,.43,.09],[1.05,-.70,-.42],[.28,-1.16,.37],[-.80,-.96,.1],.34],
    [[-.57,-.53,.05],[-.20,-.19,.29],[.13,.18,.26],[.63,.48,-.06],.12],
  ],
  drift: [
    [[1.28,.33,.08],[.36,1.07,-.2],[-.21,.90,.39],[-1.53,.40,-.20],.28],
    [[1.28,.33,.07],[.32,.06,.62],[-.18,-.52,.04],[-1.46,-.33,.01],.30],
    [[.98,.26,-.08],[.18,-.53,-.18],[-.15,-.93,.37],[-.88,-1.05,.02],.14],
    [[.88,.26,.04],[.38,.27,.49],[-.75,-.09,-.23],[-1.61,.12,.1],.065],
  ],
};

export const orbStripCount = (appearance: OrbAppearance) => forms[appearance.family].length;

export function sampleOrbStrip(a: OrbAppearance, index: number, t: number, across: number): Point {
  const [p0, p1, p2, p3, width] = forms[a.family][index]!;
  const u = 1 - t;
  const coordinate = (k: 0 | 1 | 2) => u*u*u*p0[k] + 3*u*u*t*p1[k] + 3*u*t*t*p2[k] + t*t*t*p3[k];
  const tangent = (k: 0 | 1) => u*u*(p1[k]-p0[k]) + 2*u*t*(p2[k]-p1[k]) + t*t*(p3[k]-p2[k]);
  const dx = tangent(0), dy = tangent(1);
  const length = Math.hypot(dx, dy) || 1;
  const taper=Math.max(0,Math.sin(Math.PI*t));
  const profile={veil:{power:.53,turn:.82,fold:.075,ridge:.72},helix:{power:.81,turn:.96,fold:.028,ridge:1.18},calyx:{power:.42,turn:.29,fold:.018,ridge:1.62},rift:{power:.61,turn:.34,fold:.064,ridge:1.12},drift:{power:1.04,turn:.68,fold:.055,ridge:.60}}[a.family];
  const envelope=Math.pow(taper,profile.power);
  // Distinct cross-sections with stable ID, family and tapered endpoints.
  const turn=profile.turn*Math.sin(t*4.5+index*1.7+a.phase);
  const jagged=a.family==='rift'?(2/Math.PI)*Math.asin(Math.sin(t*19+index+a.phase)):Math.sin(t*14+index+a.phase);
  const pleat=jagged*profile.fold*envelope;
  const widthMod=a.family==='calyx'?.88+.24*Math.sin(t*Math.PI):a.family==='drift'?1+.16*Math.sin(t*9+a.phase):a.family==='rift'?1+.15*jagged:1;
  const span=across*width*envelope*a.spread*widthMod;
  const x = coordinate(0) - dy / length * (span*Math.cos(turn) + pleat);
  const y = coordinate(1) + dx / length * (span*Math.cos(turn) + pleat);
  const section=1-Math.abs(across);
  const ridge=width*envelope*Math.pow(section,a.family==='calyx'?.55:a.family==='veil'?1.5:1)*profile.ridge;
  const foldedDepth=a.family==='veil'?.035*envelope*Math.sin(across*Math.PI*2+t*6):a.family==='rift'?.045*envelope*jagged*across:0;
  return [x*a.spread,y*a.stretch,coordinate(2)+span*Math.sin(turn)+ridge+foldedDepth];
}
