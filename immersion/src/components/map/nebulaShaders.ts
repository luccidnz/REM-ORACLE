import {nebulaOctaveCount} from '@/core/map/nebulaProfile';
export const skyProjection = `
    // Keep the infinite sky at the neutral 54 degree vertical field.
    // The adaptive lens magnifies the map and its nearby dust only.
    clip.xy *= 1.9626105 / max(.001,projectionMatrix[1][1]);
`;
export const vertexShader = `
  varying vec3 vPosition;
  void main() {
    vPosition = position;
    // Infinite sky: camera rotation only. Never fly outside the atmosphere.
    vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    ${skyProjection}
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

    // The Liminal Veil is a continuous spherical painting, not a plane
    // behind the UI. Its folds are anchored to the world and wrap through
    // every longitude. Dream objects retain the darker central breathing room.
    // Only the default Oracle realm uses this composition. Low-power rendering
    // keeps its established single-octave shader path.
    ${safeOctaves>1?`
    vec3 liminalVeil(vec3 d) {
      float longitude=atan(d.x,-d.z);
      float elevation=asin(clamp(d.y,-1.0,1.0));
      float age=uTime*.007;
      // Turbulence is evaluated in Cartesian space, so there is no texture seam
      // or distortion at the longitude boundary/poles.
      float fog=fbm(d*8.4+vec3(4.7,11.2,2.9)+vec3(age,0.0,-age*.7));
      fog/=1.0-pow(.5,float(${safeOctaves}));
      float fine=noise(d*36.0+vec3(7.1,2.2,19.4));
      float grain=noise(d*113.0+vec3(31.3,12.4,4.2));
      float turbulence=(fog-.5)*.14+(fine-.5)*.024;
      // A tilted, broken ribbon of luminous matter crosses the upper canopy.
      // Two differently curving banks give it structural depth, not symmetry.
      float crown=.105+.225*sin(longitude+.92)+.087*sin(2.0*longitude+.10)
        +.040*sin(4.0*longitude-.50);
      float lower=-.39+.09*sin(longitude-1.55)-.065*sin(3.0*longitude+.85);
      float a=elevation-crown+turbulence;
      float b=elevation-lower-turbulence*.70;
      float arc=.38+.62*smoothstep(-.85,.70,sin(longitude+1.10));
      float counter=.35+.65*smoothstep(-.80,.75,cos(longitude-1.3));
      // Deep indigo, ink-blue and near-black, punctuated by pale teal ionisation.
      // The palette is linear-light and goes through Three's colour-space transform.
      vec3 ink=vec3(.0025,.0045,.012);
      vec3 mineral=mix(vec3(.055,.027,.15),uPrimary,.24);
      vec3 dusk=mix(vec3(.032,.084,.20),uSecondary,.28);
      vec3 jade=mix(vec3(.028,.29,.32),uSecondary,.16);
      vec3 silver=vec3(.31,.62,.64);
      float density=smoothstep(.25,.79,fog)*(.63+.37*fine);
      float mantle=exp(-abs(a)*9.3)*arc;
      float under=exp(-abs(b)*11.5)*counter;
      float dark=(1.0-smoothstep(.014,.078,abs(a+.052+(fine-.5)*.028)));
      float crescent=exp(-abs(a-.057)*18.0)*arc;
      float broken=smoothstep(.29,.67,fog+fine*.13);
      // Fibres are traced along the signed fold, making the lit edge look
      // pleated and frayed instead of uniformly radiating like a halo.
      float fibrePhase=106.0*a+8.0*sin(4.0*longitude+fog*3.6)+fine*4.8;
      float fibre=pow(.5+.5*sin(fibrePhase),6.0);
      float whisker=pow(.5+.5*sin(90.0*b-13.0*sin(longitude*3.0)+fine*6.0),5.0);
      float lip=exp(-abs(a-(.022+.023*sin(longitude*5.0+fine*3.0)))*55.0);
      float filigree=lip*arc*broken*(.35+.65*fibre);
      float fragments=smoothstep(.62,.82,fine)*smoothstep(.48,.78,grain);
      vec3 col=ink+mineral*density*.065;
      col+=mineral*mantle*(.40+1.02*density);
      col+=dusk*crescent*(.14+.80*density);
      col+=jade*mantle*broken*(.12+.44*fibre);
      col*=1.0-dark*arc*.72;
      col+=jade*filigree*.85;
      col+=silver*lip*arc*broken*.095;
      col+=silver*filigree*fragments*.45;
      col+=dusk*under*(.26+.87*density);
      col+=jade*under*whisker*broken*.27;
      // A second, offset extinction front throws cool light into the lower
      // curtain. The middle stays recessed to keep small sculptures readable.
      float shelf=exp(-abs(b+.09+fine*.026)*22.0)*counter;
      col+=mix(mineral,jade,.58)*shelf*density*(.30+.47*whisker);
      col*=.83+.35*grain;
      // Extremely sparse tiny bright flecks on the lit folds only; the real
      // 3D star field still owns the astronomical points and depth parallax.
      col+=silver*fragments*(.045*mantle+.025*under)*broken;
      // Backlight the existing broken banks with narrow strands of gas.
      // Work on the sphere, reusing all three turbulence scales.
      float wisp=a+.043+.055*sin(longitude*2.0+fog*3.1)
        +.018*(fine-.5)+.009*(grain-.5);
      float veins=abs(wisp+.015*sin(93.*wisp+fine*3.5+fog*7.));
      float rimLight=exp(-veins*63.)*arc;
      float eddy=smoothstep(.22,.75,fog+.36*grain-.15);
      col+=mix(mineral,jade,eddy)*rimLight*(.22+.82*fragments+.41*eddy);
      col+=silver*exp(-veins*320.)*broken*arc*(.06+.15*grain);
      float smoke=smoothstep(.32,.77,fog*.47+fine*.31+grain*.22);
      float river=exp(-abs(b-.05+.052*fog+.018*fine)*24.)*counter;
      col+=mix(dusk,jade,.64)*river*smoke*(.20+.48*whisker);
      col+=mix(silver,jade,.48)*fragments*(.18*under+.27*mantle);
      // Sparse pinpricks embedded in the cloud banks. The envelope
      // vanishes before every cell boundary, including at the poles.
      vec3 cell=d*109.;
      float seed=hash(floor(cell)+vec3(11.,7.,3.));
      vec3 delta=fract(cell)-.5;
      float mote=1.-smoothstep(.002,.060,dot(delta,delta));
      float cluster=clamp(1.7*mantle+1.4*under+.23*density,0.,1.);
      col+=mix(silver,vec3(.96,.77,.57),seed)*cluster*mote*
        smoothstep(.74,1.,seed)*(.15+.74*grain);
      // The occultation is fixed to the sky, independent of map scale and
      // dream positions. Chord distance discards the antipode and avoids a
      // seam at the longitude cut. Reuse the veil's existing noise samples.
      vec3 axis=normalize(vec3(-.343,.182,-.922));
      vec3 offset=d-axis;
      if(dot(offset,offset)<.1024){
        vec3 east=normalize(cross(axis,vec3(0.,1.,0.)));
        vec3 north=cross(east,axis);
        vec2 q=vec2(dot(d,east),dot(d,north))/.089;
        float r=length(q);
        float edge=r-1.;
        float veilFade=1.-smoothstep(2.35,3.35,r);
        float incidence=dot(q,vec2(.8,.6))/max(.001,r);
        float sun=smoothstep(-.72,1.,incidence);
        vec3 frost=mix(vec3(.15,.10,.42),vec3(.26,1.,.82),sun);
        float flare=exp(-abs(edge)*3.4)*(.16+.84*sun);
        float light=pow(max(0.,incidence),18.);
        float plume=smoothstep(.28,.76,.55*grain+.45*fine);
        col+=frost*flare*(.17+.58*plume+1.3*light)*veilFade;
        float disc=1.-smoothstep(-.016,.016,edge);
        float terrain=smoothstep(.27,.75,.57*fine+.43*grain);
        vec3 basalt=vec3(.0018,.003,.011)+vec3(.006,.009,.021)*terrain;
        basalt+=frost*(.06+.45*terrain)*sun*pow(min(r,1.),9.);
        col=mix(col,basalt,disc);
        col+=frost*(.22+.85*sun+light)*exp(-abs(edge)*62.);
        // Thin oblique dust stream, eclipsed at the far side.
        vec2 plane=mat2(.966,-.259,.259,.966)*q;
        float orbit=length(plane*vec2(1.,4.8));
        float transit=1.-disc*smoothstep(-.025,.025,plane.y);
        float braid=pow(.5+.5*sin(orbit*19.+fine*2.),2.);
        float dustBand=smoothstep(1.33,1.50,orbit)*(1.-smoothstep(1.6,2.27,orbit));
        col+=mix(vec3(.44,.28,.63),silver,sun)*transit*(
          dustBand*(.035+.27*braid)*(.3+.7*grain)
          +.27*exp(-abs(orbit-2.36)*30.));
      }
      return col/(vec3(1.0)+col*.45);
    }
    `:''}

    void main() {
      ${safeOctaves>1?`
      if(uRealm<.5){
        gl_FragColor=vec4(liminalVeil(normalize(vPosition)),1.0);
        #include <colorspace_fragment>
        return;
      }
      `:''}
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


