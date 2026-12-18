import {nebulaOctaveCount} from '@/core/map/nebulaProfile';
export const vertexShader = `
  varying vec3 vPosition;
  void main() {
    vPosition = position;
    // Infinite sky: camera rotation only. Never fly outside the atmosphere.
    vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    gl_Position = clip.xyww;
  }
`;

export function createFragmentShader(octaves: number): string {
  const safeOctaves = nebulaOctaveCount(octaves);
  return `
    precision highp float;
    varying vec3 vPosition;
    uniform float uTime;
    uniform vec3 uVoid;
    uniform vec3 uPrimary;
    uniform vec3 uSecondary;
    uniform vec4 uField;
    uniform float uRealm;

    float hash(vec3 p) {
      p = fract(p * 0.3183099 + vec3(.1,.2,.3));
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }

    float noise(vec3 p) {
      vec3 i = floor(p);
      vec3 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                     mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                     mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
    }

    float fbm(vec3 p) {
      float value = 0.0;
      float amplitude = 0.5;
      for (int i = 0; i < ${safeOctaves}; i++) {
        value += amplitude * noise(p);
        p *= 2.03;
        amplitude *= 0.5;
      }
      return value;
    }

    void main() {
      vec3 p = normalize(vPosition) * 3.8;
      p.xz=mat2(uField.x,uField.y,-uField.y,uField.x)*p.xz;
      float cloud = fbm(p + vec3(uTime * 0.008, -uTime * 0.004, uTime * 0.006));
      float norm=1.0-pow(.5,float(${safeOctaves}));
      cloud=cloud/max(.5,norm);
      float veil = smoothstep(0.31, 0.84, cloud);
      float band = sin(p.y * 2.8 + p.x * 1.4 + uTime * 0.01) * 0.5 + 0.5;
      vec3 nebula = mix(uPrimary, uSecondary, band);
      float latitude = p.y + .30 * p.x + .38 * sin(p.z * 2.2*uField.z + cloud * 3.0)+uField.w*.45;
      float ribbon = 1.0 - smoothstep(.04, .58, abs(latitude + .16));
      // A second low-cost, folded dust lane makes the sky read as a deep
      // atmosphere rather than a flat two-colour gradient. No extra texture.
      float filament=sin(p.x*8.0+p.z*5.0+cloud*9.0)*.5+.5;
      float dust=smoothstep(.48,.83,cloud)*(.25+.75*filament);
      float darkLane=1.0-smoothstep(.015,.16,abs(latitude-.10*sin(p.x*3.7)));
      vec3 base=mix(vec3(.009,.012,.032),uVoid,.40);
      float folds = .5+.5*sin(p.x*3.7-p.z*2.1+3.4*cloud);
      float haze = smoothstep(.28,.76,cloud)*(.55+.45*folds);
      vec3 colour = mix(base, nebula, veil * .15 + ribbon * (.035 + .18 * cloud));
      colour += mix(uPrimary,uSecondary,folds)*haze*.035;
      colour += uSecondary * ribbon * ribbon * veil * (.045+.10*dust);
      float brokenCloud=smoothstep(.28,.79,cloud)*(.38+.62*filament);
      colour += mix(uPrimary,uSecondary,.35)*brokenCloud*ribbon*.055;
      // Large-scale asymmetrical extinction and finer ionised filaments.
      // Reuse the cloud field, keeping the original noise/octave budget.
      ${safeOctaves>1?`
      float horizon = .46 + .54 * smoothstep(-2.0,2.0,p.z+.31*p.x);
      float gulf = smoothstep(.18,.77,cloud) * smoothstep(.03,.9,abs(latitude));
      float filamentVeil = pow(max(0.0,.5+.5*sin(p.x*5.2-p.z*3.8+cloud*8.0)),5.0);
      float aperture = 1.0-smoothstep(.08,.68,abs(latitude+.38+.24*sin(p.z*1.9)));
      colour *= mix(.76,1.0,horizon);
      colour += mix(uPrimary,uSecondary,.62)*aperture*veil*(.025+.055*filamentVeil);
      colour *= 1.0-.18*gulf;
      colour *= 1.0-.33*darkLane*veil;
      // Depth is suggested by large-scale voids, backlit dust silhouettes
      // and a broken luminous front, using the existing noise field.
      float cavity=smoothstep(.18,.48,cloud);
      float ridge=1.0-smoothstep(.025,.19,abs(cloud-.59));
      float shell=pow(max(0.0,.5+.5*sin(latitude*4.5+cloud*7.5+p.x*.8)),3.0);
      float crest=ridge*shell*(.30+.70*aperture);
      vec3 ion=mix(uSecondary,uPrimary,.23+.54*folds);
      colour*=.66+.34*cavity;
      colour+=ion*crest*.105;
      colour+=mix(uPrimary,uSecondary,.68)*smoothstep(.57,.88,cloud)*(.065+.09*ribbon);
      `:''}
      // Art-directed horizon: use angular, world-space silhouettes, not a
      // screen-space gradient. Every realm has an asymmetrical composition.
      // Cloud fields provide occlusion and filament detail without raymarching.
      vec3 direction=normalize(vPosition);
      vec3 horizonTint=mix(uPrimary,uSecondary,.70);
      float fine=cloud;
      ${safeOctaves>1?`
      fine=noise(p*5.2+vec3(13.3,4.7,9.1)+vec3(uTime*.005,0.0,0.0));
      `:''}
      float fibre=pow(max(0.0,.5+.5*sin(p.x*15.2+p.z*8.7+cloud*13.0+fine*2.1)),7.0);
      float wisps=smoothstep(.32,.78,cloud)*(.28+.72*fine);
      float macro=0.0;
      if(uRealm<.5){
        // Oracle: an opened rift in the far celestial fabric, offset from
        // the default viewing axis so the dream sculptures own the centre.
        // The luminous rift occupies the upper/side canopy on initial orbit,
        // with a torn asymmetrical edge and a darker basin behind the dreams.
        vec3 gateAxis=normalize(vec3(.11,.28,-1.0));
        float distanceFromGate=acos(clamp(dot(direction,gateAxis),-1.0,1.0));
        float warp=.070*sin(p.x*2.7+p.y*3.8)+.16*(cloud-.5);
        float signedGate=distanceFromGate-(.48+warp);
        float gate=abs(signedGate);
        float crescent=smoothstep(-.64,.48,direction.y+.28*direction.x+cloud*.42);
        float mantle=(1.0-smoothstep(.025,.32,gate))*(.30+.70*crescent);
        float edge=(1.0-smoothstep(.008,.075,gate))*(.20+.80*wisps);
        float hollow=1.0-smoothstep(.21,.42,distanceFromGate);
        colour*=1.0-.44*hollow;
        colour+=mix(uPrimary,uSecondary,.28)*mantle*(.16+.56*wisps);
        colour+=mix(horizonTint,vec3(.23,.66,.75),.38)*edge*(.19+.46*fibre);
        ${safeOctaves>1?`
        // Two broken ionisation fronts, using the already evaluated noise.
        // The asymmetric palette evokes deep teal/indigo rather than a ring.
        float tear=signedGate+.095*sin(p.y*7.0-p.x*3.1+fine*4.2);
        float shoulder=(1.0-smoothstep(.014,.14,abs(tear-.12)))*crescent;
        float second=(1.0-smoothstep(.012,.10,abs(tear+.14)))*wisps;
        float extinction=smoothstep(.24,.65,cloud)*(1.0-smoothstep(.03,.15,abs(tear-.05)));
        colour*=1.0-.28*extinction;
        colour+=mix(uSecondary,vec3(.10,.42,.54),.42)*shoulder*(.14+.40*wisps);
        colour+=mix(uPrimary,vec3(.34,.53,.82),.24)*second*(.12+.28*fibre);
        `:''}
        macro=mantle;
      }else if(uRealm<1.5){
        // Midnight: a broken galactic arc with a narrow luminous crest.
        float arm=p.y+.54*p.x+.52*sin(p.z*1.7)+.30*(cloud-.5);
        float band=1.0-smoothstep(.04,.94,abs(arm));
        float crest=1.0-smoothstep(.018,.23,abs(arm+.18));
        colour=colour*.52+horizonTint*band*(.10+.37*wisps)+mix(uSecondary,vec3(.55,.62,.82),.20)*crest*(.05+.24*fibre);
        macro=band;
      }else if(uRealm<2.5){
        // Aurora/forest: layered ribbed curtains, with an illuminated fold.
        float fold=p.x*2.7+p.z*1.15+cloud*3.8;
        float curtain=pow(.5+.5*sin(fold),5.0);
        float drape=1.0-smoothstep(.20,2.0,abs(p.y-.28*sin(fold*.7)-.22));
        float ridge=pow(.5+.5*sin(fold*1.9+.8*fine),12.0);
        colour=colour*.59+mix(uPrimary,uSecondary,cloud)*drape*curtain*(.12+.42*wisps)+horizonTint*drape*ridge*.15;
        macro=drape*curtain;
      }else if(uRealm<3.5){
        // Ocean: great undulating tidal sheets, separated by dark troughs.
        float swell=p.y+.66*sin(p.x*1.5+p.z*.7+uTime*.012)+.46*cloud;
        float current=pow(.5+.5*cos(swell*2.4),5.0);
        float foam=pow(.5+.5*cos(swell*2.4+.35),17.0);
        colour=colour*.60+horizonTint*current*(.10+.32*wisps)+mix(uSecondary,vec3(.50,.68,.82),.18)*foam*fibre*.23;
        macro=current;
      }else{
        // Ember: irregular ionised fracture faces with a blackened basin.
        float fault=p.y-.70*abs(p.x+.5)+.55*sin(p.z*1.8)+.55*cloud;
        float front=1.0-smoothstep(.045,.73,abs(fault));
        float edge=1.0-smoothstep(.012,.19,abs(fault-.10));
        colour=colour*.60+mix(uSecondary,uPrimary,veil)*front*(.12+.42*wisps)+mix(uSecondary,vec3(.78,.48,.22),.16)*edge*fibre*.30;
        macro=front;
      }
      // Restrained high-frequency wisps live only on the structured horizon.
      // Keep broad negative space and avoid flattening the sculptures into it.
      colour+=mix(uPrimary,uSecondary,.42)*fibre*wisps*macro*.13;
      // Quiet astronomical contrast without additional noise samples. The
      // atmosphere remains a background, not an equally bright competing orb.
      float cloudEdge=1.0-smoothstep(.025,.23,abs(cloud-.60));
      float depthFalloff=smoothstep(.30,.85,cloud);
      float directionField=.5+.5*sin(p.z*2.7+p.y*1.8+cloud*4.0);
      vec3 dustTint=mix(uPrimary,uSecondary,directionField);
      colour+=dustTint*cloudEdge*depthFalloff*(.045+.09*ribbon);
      // Sculpt a distant luminous horizon, with extinction in front of it.
      // No extra noise evaluations; battery tier retains its prior path.
      ${safeOctaves>1?`
      float horizonDepth=smoothstep(-2.2,2.5,p.z+.42*p.x);
      float backlit=cloudEdge*depthFalloff*(.25+.75*horizonDepth);
      float extinction=smoothstep(.35,.72,cloud)*(1.0-smoothstep(.08,.65,abs(latitude-.25)));
      colour*=1.0-.22*extinction;
      colour+=mix(uSecondary,uPrimary,horizonDepth)*backlit*.12;
      `:''}
      // Retain deep negative space; lift the structured luminous front only.
      colour*=.86+.37*smoothstep(.28,.72,cloud);
      colour=colour/(vec3(1.0)+colour*.37);
      gl_FragColor = vec4(colour, 1.0);
      #include <colorspace_fragment>
    }
  `;
}

