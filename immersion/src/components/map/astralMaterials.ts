// Family-specific optical response on distinct spatial geometry. One body draw call.
export const orbVertex = `
  attribute float sheet;
  varying vec2 vUv;
  varying float vSheet;
  varying vec3 vN;
  varying vec3 vView;
  void main() {
    vUv = uv;
    vSheet = sheet;
    vN = normalMatrix * normal;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

export const orbFragment = `
  varying vec2 vUv;
  varying float vSheet;
  varying vec3 vN;
  varying vec3 vView;
  uniform vec3 uBody;
  uniform vec3 uRim;
  uniform vec3 uAccent;
  uniform float uTime;
  uniform float uPhase;
  uniform float uLucid;
  uniform float uFocus;
  uniform float uFamily;
  uniform float uKept;
  uniform float uResonance;
  uniform float uFinish;
  // Smooth mineral inclusions, not a repeating sine stripe. Local UVs and the
  // stable per-dream phase preserve the finish across both renderer paths.
  float mineralHash(vec2 p){
    p=fract(p*vec2(.1031,.11369));
    p+=dot(p,p.yx+19.19);
    return fract(p.x*p.y*(p.x+p.y));
  }
  float mineralNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.0-2.0*f);
    return mix(mix(mineralHash(i),mineralHash(i+vec2(1.,0.)),f.x),
               mix(mineralHash(i+vec2(0.,1.)),mineralHash(i+vec2(1.,1.)),f.x),f.y);
  }
  void main() {
    float t = vUv.x;
    float w = 2.0 * vUv.y - 1.0;
    vec3 n = normalize(vN + vec3(0.0,0.0,.001));
    if (!gl_FrontFacing) n = -n;
    vec3 viewDir = normalize(vView + vec3(0.0,0.0,.0001));
    float face = clamp(dot(n, normalize(vec3(-.55,.45,.85))),0.0,1.0);

    // Liminal collection: the original finish behaves like five different
    // substances. This replaces the accumulated optical overlays rather than
    // stacking yet another effect. Explicit Studio finishes keep their paths.
    // The same branch is used by stand-alone and dense-batched dream bodies.
    if(uFinish<.5){
      float facing=clamp(abs(dot(n,viewDir)),0.0,1.0);
      float rim=pow(1.0-facing,2.1);
      float light=.26+.74*face;
      float phase=uPhase+vSheet*.43;
      float identityGrain=.5+.5*sin(t*(9.0+2.0*sin(uPhase))+w*4.0+3.2*sin(t*4.0-w*6.0+phase));
      float scope=.5+.5*sin(t*5.0-w*3.0+phase);
      float edge=smoothstep(.76,.99,abs(w));
      float channel=1.0-smoothstep(.025,.25,abs(sin(t*14.0+w*8.0+phase)));
      vec3 deep=uBody*.04;
      vec3 pigment=mix(uBody,uAccent,.16);
      vec3 col=deep;
      float alpha=1.0;
      if(uFamily<.5){
        // Translucent, interference-silk membranes: opalescent colour blooms
        // travel through broad folds, with dry unlit negative spaces.
        float fold=.5+.5*sin(t*9.0+w*5.6+3.8*sin(t*4.2-w*3.0+phase));
        float thin=smoothstep(.29,.83,fold);
        vec3 silk=mix(uBody,uAccent,.32+.40*rim);
        col=mix(deep,silk*(.35+.65*light),thin);
        col+=mix(uBody,uRim,.48)*(rim*.21+channel*thin*.12);
        alpha=.26+.51*thin+.12*rim;
      }else if(uFamily<1.5){
        // Helix: dark woven tendons conducting bright colour along their
        // actual length. Counter-current is broad enough to read at distance.
        float current=pow(.5+.5*cos(t*13.0+phase-uTime*.27),3.0);
        float rib=pow(.5+.5*cos(w*8.0-t*15.0+phase),4.0);
        col=uBody*(.13+.30*light)+mix(uBody,uRim,.56)*current*(.26+.50*rib);
        col+=uRim*rim*(.05+.15*current);
      }else if(uFamily<2.5){
        // Mineral calyx: dense opaque stone, with moss-like internal strata
        // and soft light diffusing through the fractured mineral surface.
        vec2 stone=vec2(t*6.3,w*3.4)+vec2(phase,vSheet*1.37);
        float cloud=mineralNoise(stone);
        float grain=mineralNoise(stone*3.13+vec2(3.7,9.1));
        float stratum=smoothstep(.17,.82,.70*cloud+.30*grain);
        float vein=1.0-smoothstep(.012,.12,abs(cloud-.55));
        vec3 mineral=mix(uBody*.075,pigment*.88,stratum);
        col=mineral*(.35+.65*light)+uBody*cloud*.16;
        col+=mix(uAccent,uRim,.30)*vein*grain*.16+uRim*rim*.035;
      }else if(uFamily<3.5){
        // Obsidian rift: blackened plate faces, abrupt glowing fracture edges.
        vec2 plate=vec2(t*5.6,w*2.8)+vec2(phase,vSheet*2.4);
        float fault=mineralNoise(plate);
        float fracture=1.0-smoothstep(.014,.10,abs(fault-.53));
        float broken=smoothstep(.25,.72,mineralNoise(plate*2.7+4.1));
        float darkFacet=.35+.65*floor(min(.999,scope)*4.0)/3.0;
        col=uBody*(.065+.29*light*darkFacet)+mix(uBody,uRim,.43)*fracture*(.17+.56*broken);
        col+=uAccent*rim*.18;
      }else{
        // Ink drift: saturated, liquid pigment pooling through ribbons.
        float swirl=.5+.5*sin(t*11.0-w*7.0+4.2*sin(t*5.0+w*4.0+phase));
        float pool=smoothstep(.20,.79,swirl);
        col=mix(uBody*.09,pigment*.88,pool)*(.58+.42*light);
        col+=mix(uAccent,uBody,.70)*pow(identityGrain,5.0)*pool*.27;
        col+=uRim*rim*.085;
      }
      // Small-scale readability without bleaching every identity towards
      // silver. Selection and resonance remain meaningful separate signals.
      col+=uBody*.075;
      col+=mix(uBody,uRim,.48)*(.08*edge+.14*uFocus+.24*uResonance);
      float keep=smoothstep(.82,.96,cos(t*38.0+vSheet*2.0+uPhase));
      col+=vec3(1.0,.72,.32)*uKept*keep*edge*.44;
      col+=mix(uRim,vec3(1.0,.85,.55),.28)*uLucid*channel*.055;
      gl_FragColor=vec4(col,clamp(alpha+.10*uFocus,0.0,1.0));
      #include <colorspace_fragment>
      return;
    }

    // Each family is a different material, not a different tint of the same object.
    float grain = .5+.5*sin(t*17.0 + w*9.0 + 2.0*sin(w*7.0+t*8.0+uPhase));
    float textureSignal;
    float accentMix;
    float glint;
    if (uFamily < .5) {
      // Veil: soft overlapping interference folds.
      textureSignal = .5+.5*cos(t*31.0 + w*8.0 + 3.2*sin(t*11.0+w*5.0+uPhase));
      accentMix = .32+.24*sin(t*8.0+w*3.0);
      glint = pow(max(0.0,textureSignal),5.0)*.35;
    } else if (uFamily < 1.5) {
      // Helix: braided conductive fibres with opposing channels.
      float braid = sin(t*24.0+w*12.0+uPhase)*sin(t*31.0-w*10.0-uPhase);
      textureSignal = .5+.5*braid;
      accentMix = .22+.28*smoothstep(-.4,.4,sin(t*16.0+w*7.0));
      glint = pow(max(0.0,textureSignal),8.0)*.64;
    } else if (uFamily < 2.5) {
      // Calyx: branching mineral veins and deep opalescent folds.
      float vein = abs(sin(w*10.0 + t*19.0 + 2.5*sin(t*16.0+vSheet)));
      textureSignal = .22+.78*(1.0-smoothstep(.04,.35,vein));
      accentMix = .18+.46*smoothstep(.18,.8,abs(w));
      glint = textureSignal*.42;
    } else if (uFamily < 3.5) {
      // Rift: fractured, uneven obsidian plates divided by light.
      vec2 cell = floor(vec2(t*21.0+w*2.1, w*7.0+t*3.0));
      float plate = fract(sin(dot(cell,vec2(127.1,311.7))+uPhase)*43758.5453);
      float fault = abs(sin(w*7.0+t*26.0+2.0*sin(t*9.0+uPhase)));
      textureSignal = .12+.75*plate;
      accentMix = .08+.24*plate;
      glint = (1.0-smoothstep(.025,.22,fault))*.72;
    } else {
      // Drift: flowing ink eddies, not parallel ribs.
      float flow = sin(t*25.0+w*12.0+3.5*sin(w*4.0-t*10.0+uPhase));
      textureSignal = .5+.5*flow;
      accentMix = .30+.31*sin(t*10.0-w*5.0+uPhase);
      glint = pow(max(0.0,textureSignal),3.0)*.36;
    }
    // Distinguish material response as well as surface patterns. Calyx is dense
    // opal, rift is dark mineral, veil is diffuse, helix is conductive, drift is ink.
    float light = .20 + .55*face + .28*textureSignal*face + .06*grain;
    float familyRim=1.0;
    if(uFamily<.5){light=.29+.40*face+.19*textureSignal;familyRim=.75;}
    else if(uFamily<1.5){light=.14+.42*face+.36*textureSignal*face;familyRim=.85;}
    else if(uFamily<2.5){light=.32+.42*face+.19*textureSignal;familyRim=.56;}
    else if(uFamily<3.5){light=.07+.30*face+.25*textureSignal;familyRim=.64;}
    else{light=.18+.46*face+.20*textureSignal;familyRim=.58;}
    vec3 colour = mix(uBody, uAccent, clamp(accentMix+.08*mod(vSheet,2.0),0.0,.8)) * light;
    // Family-specific optical behaviour in linear colour space. Keep the
    // bright ID hue as a recognisable trace, not a universal metallic coating.
    float glintWeight=uFamily<.5?.34:uFamily<1.5?.62:uFamily<2.5?.26:uFamily<3.5?.46:.18;
    colour += mix(uRim,uAccent,.32)*glint*(.32+.68*face)*glintWeight;
    float edge = smoothstep(.74,1.0,abs(w));
    float seam = 1.0-smoothstep(.015,.19,abs(w));
    float window = sin(t*3.14159);
    float direction=uFamily<.5?-.32:uFamily<1.5?.86:uFamily<2.5?.12:uFamily<3.5?.24:-.46;
    float pulse = .5+.5*cos(t*7.0-uTime*direction+uPhase+vSheet);
    vec3 filament = mix(uRim, vec3(1.0,.85,.55), uLucid*.45);
    colour += mix(uBody,uRim,.58)*edge*(.12+.23*face)*familyRim;
    colour += filament*seam*(.13+.22*window*pulse+.28*uFocus)*familyRim;
    if(uFamily<.5){
      // Interference: an airy surface with irregular translucent-looking bands.
      float interference=.5+.5*sin(t*12.0-w*7.0+uPhase);
      float haze=smoothstep(.22,.85,textureSignal);
      colour=mix(colour*.58,colour+mix(uAccent,uRim,interference)*.20,haze);
    }else if(uFamily<1.5){
      // Conductive filaments in an almost black braided substrate.
      float filigree=pow(textureSignal,4.0);
      colour=colour*.47+mix(uBody,uRim,.35)*filigree*.23;
    }else if(uFamily<2.5){
      // Dense cloudy opal: satin interior, veins rather than polished foil.
      float strata=.5+.5*sin(t*16.0+w*4.0+2.0*sin(t*8.0+vSheet));
      colour=mix(colour*.66,uBody*.50+uAccent*.11,strata*.55)+uAccent*textureSignal*.07;
    }else if(uFamily<3.5){
      // Broken dark stone with fine discontinuous luminous faults.
      colour=colour*.65+mix(uBody,uRim,.38)*glint*.24;
    }else{
      // Ink drift: flowing dark pools and isolated suspended pigment.
      float pool=smoothstep(.27,.78,textureSignal);
      float pigment=pow(max(0.0,.5+.5*sin(t*38.0-w*9.0+2.0*sin(t*12.0+w*6.0))),7.0);
      vec3 ink=mix(uBody*.045,uBody*.48+uAccent*.11,pool);
      colour=mix(colour,ink,.78*(1.0-edge))+uRim*pigment*.095*(1.0-edge);
    }
    // Saved favourites and pins gain fine, warm edge markings, independent of colour.
    float keptMarks = smoothstep(.82,.95,cos(t*38.0+vSheet*2.0+uPhase));
    colour += vec3(1.0,.72,.32)*uKept*keptMarks*edge*.52;
    colour += uRim*uFocus*(.045+.15*edge);
    colour += uRim*uResonance*(.22+.25*edge+.14*seam);
    float fresnel=pow(1.0-clamp(abs(dot(n,viewDir)),0.0,1.0),2.6);
    float internal=.5+.5*sin(t*19.0+w*7.0+vSheet*2.4-uTime*.42+uPhase);
    colour += mix(uRim,uAccent,.32)*fresnel*(.10+.16*internal+.17*uFocus);
    // A soft, non-metallic luminous floor improves small-signature legibility.
    colour += mix(uBody,uRim,.26)*.13;
    colour += uRim*fresnel*.065;
    // Broad, continuous inner illumination instead of thin metallic striping.
    float inner=pow(max(0.0,.5+.5*sin(t*5.0+w*2.0+uPhase-uTime*.18)),2.0);
    vec3 halfDir=normalize(viewDir+normalize(vec3(-.35,.48,.85)));
    float softSpec=pow(max(0.0,dot(n,halfDir)),14.0);
    float spectral=.5+.5*sin(5.5*fresnel+uPhase+vSheet*.38);
    vec3 optical=mix(uAccent,uRim,spectral);
    colour += optical*fresnel*fresnel*(uFamily<.5?.10:uFamily<2.5?.16:.055);
    float depthTint=.5+.5*sin(3.0*n.x+2.0*n.y+uPhase);
    vec3 core=mix(uBody,uAccent,.18+.25*depthTint);
    colour += core*inner*(.10+.13*face)+uRim*softSpec*(uFamily>1.5&&uFamily<2.5?.23:.09);
    // A broad, world-facing mineral shadow and family-specific depth response.
    // Preserve stable ID hues and the shared shader used by dense batches.
    float volumeLight=.5+.5*dot(n,normalize(vec3(.31,.72,.54)));
    float pockets=.5+.5*sin(t*9.0-w*4.0+2.6*sin(t*5.0+vSheet+uPhase));
    if(uFamily<.5){
      // Veil: luminous suspended folds, with quiet gaps between layers.
      float fold=smoothstep(.19,.83,pockets);
      colour=mix(colour*.69,colour+uAccent*.085,fold);
    }else if(uFamily<1.5){
      // Helix: opposing current channels inside the braided body.
      float channel=pow(.5+.5*cos(t*13.0-w*9.0+uPhase+vSheet*1.7),5.0);
      colour=colour*(.77+.28*volumeLight)+mix(uAccent,uRim,.36)*channel*.16;
    }else if(uFamily<2.5){
      // Calyx: deep cloudy mineral strata, with muted facet transitions.
      float cloud=smoothstep(.24,.78,pockets);
      colour=mix(colour*.72,colour+uBody*.09,cloud)*(.85+.25*volumeLight);
    }else if(uFamily<3.5){
      // Rift: obsidian mass interrupted by discontinuous internal faults.
      float fracture=pow(.5+.5*sin(t*12.0+w*8.0+vSheet*2.0+uPhase),9.0);
      colour=colour*(.68+.40*volumeLight)+uAccent*fracture*glint*.19;
    }else{
      // Drift: dark moving pigment with sparse inner luminous pockets.
      colour=mix(colour*.76,colour+uAccent*.075,smoothstep(.43,.86,pockets));
    }
    float alpha=uFamily<.5?(.36+.44*textureSignal+.16*uFocus):1.0;
    // Final optical response: different material models, not a small tint
    // applied beneath a shared lighting floor. Preserve ID palette and family
    // geometry in every finish. All modes work in the opaque dense batch too.
    vec3 identity=mix(uBody,uRim,.26);
    float facing=clamp(abs(dot(n,viewDir)),0.0,1.0);
    if(uFinish<.5){
      // Natural: satin organic matter, quiet shadow, subtle internal glow.
      colour=colour*(.65+.35*volumeLight)+identity*.035;
    }else if(uFinish<1.5){
      // Crystal: dark gemstone interior, sharp reflected facets and caustic seams.
      float facet=floor(clamp(volumeLight+.08*sin(vSheet+uPhase),0.0,.999)*5.0)/4.0;
      float spec=pow(max(0.0,dot(n,halfDir)),42.0);
      float caustic=pow(.5+.5*sin(20.0*t+8.0*w+2.0*sin(7.0*t+vSheet)),10.0);
      vec3 mineral=identity*(.045+.42*facet)+colour*.15;
      colour=mineral+mix(uRim,vec3(.84,.94,1.0),.55)*(spec*1.10+fresnel*.65)+uAccent*caustic*.32;
      // Retain the open veil family but give its folds denser mineral edges.
      alpha=mix(alpha,1.0,.50);
    }else if(uFinish<2.5){
      // Ethereal: simulated luminous vapour and a hollow contour, not metallic.
      float vapour=smoothstep(.20,.80,pockets);
      float wisps=pow(.5+.5*sin(9.0*t-5.0*w+3.0*sin(4.0*t+uPhase+vSheet)),3.0);
      vec3 mist=mix(uAccent,uRim,.72);
      colour=identity*(.035+.14*vapour)+mist*(.12+.42*fresnel+.24*wisps)+uRim*pow(1.0-facing,5.0)*.48;
      alpha=uFamily<.5?(.20+.48*vapour+.20*fresnel):1.0;
    }else{
      // Ember: blackened core with an unmistakable incandescent fault network.
      float fault=abs(sin(t*18.0+w*7.0+3.0*sin(t*8.0-w*3.0+uPhase+vSheet)));
      float fissure=1.0-smoothstep(.025,.23,fault);
      float heat=.62+.38*pockets;
      vec3 coal=identity*(.025+.14*volumeLight);
      vec3 hot=mix(vec3(.85,.12,.018),vec3(1.0,.64,.12),pow(heat,3.0));
      colour=coal+uRim*(.10+.33*fresnel)+hot*(.10*inner+fissure*(.65+.42*heat)) + uAccent*edge*.12;
      alpha=mix(alpha,1.0,.40);
    }
    // A subtle broken inner filament adds perceived depth without another mesh.
    // Use a nonuniform field instead of another regular stripe pattern.
    float branchField=abs(sin(t*12.0+w*4.0+2.7*sin(t*6.0-w*3.0+uPhase)+vSheet));
    float islands=smoothstep(.35,.83,pockets)*smoothstep(.12,.72,inner);
    float filamentTrace=(1.0-smoothstep(.02,.17,branchField))*islands;
    if(uFinish<.5)colour+=mix(uBody,uRim,.58)*filamentTrace*.19;
    else if(uFinish>1.5&&uFinish<2.5)colour+=mix(uAccent,uRim,.60)*filamentTrace*.28;
    // Stable ID-specific surface character; uneven fields prevent every member
    // of a family reading as the same polished ornament. No additional mesh.
    float idScale=1.0+.34*sin(uPhase*2.31);
    float eddy=.5+.5*sin(t*8.0*idScale+w*5.0+3.2*sin(t*4.0-w*3.0+uPhase)+vSheet);
    float inclusion=smoothstep(.64,.93,eddy)*smoothstep(.24,.84,pockets);
    if(uFinish<.5){
      if(uFamily<.5){colour=mix(colour*.65,colour+uAccent*.13,eddy);alpha*=.78+.22*eddy;}
      else if(uFamily<1.5)colour+=mix(uBody,uAccent,.35)*inclusion*.15;
      else if(uFamily<2.5)colour=mix(colour*.78,colour+uRim*.12,eddy);
      else if(uFamily<3.5)colour+=uAccent*inclusion*glint*.23;
      else colour=mix(colour*.55,colour+uAccent*.15,inclusion);
    }
    // Renaissance natural finish: light behaves differently in each form.
    // Existing explicit crystal, ethereal and ember preferences stay intact.
    if(uFinish<.5){
      float field=sin(t*13.0+w*4.0+2.4*sin(t*7.0-w*5.0+uPhase)+vSheet);
      float tide=.5+.5*sin(t*6.0-w*3.0-uTime*.27+uPhase);
      if(uFamily<.5){
        float membrane=smoothstep(.22,.8,eddy);
        float spectralBand=.5+.5*cos(7.0*fresnel+field*2.0+vSheet);
        colour=mix(uBody*.075,mix(uAccent,uRim,spectralBand)*(.19+.42*membrane),.68);
        colour+=uRim*(.12*fresnel+.18*filamentTrace);
        alpha=.24+.46*membrane+.18*fresnel+.10*uFocus;
      }else if(uFamily<1.5){
        float current=pow(.5+.5*cos(t*18.0-uTime*.65+vSheet*2.0+field),5.0);
        colour=identity*(.045+.15*volumeLight)+mix(uAccent,uRim,.45)*(current*.60+fresnel*.24);
      }else if(uFamily<2.5){
        float stratum=smoothstep(.22,.80,.5+.5*field);
        colour=mix(uBody*.09,mix(uBody,uAccent,.32)*.65,stratum)*(.48+.52*volumeLight);
        colour+=mix(uAccent,uRim,.4)*(.18*inclusion+.16*fresnel);
      }else if(uFamily<3.5){
        float fissure=1.0-smoothstep(.025,.23,abs(field));
        colour=identity*(.065+.20*volumeLight)+uAccent*fissure*(.18+.28*tide)+uRim*fresnel*.19;
      }else{
        float ink=smoothstep(.32,.78,eddy);
        colour=mix(uBody*.045,mix(uBody,uAccent,.25)*.50,ink)+uRim*inclusion*(.11+.22*tide);
        colour+=uAccent*fresnel*.18;
      }
    }
    // Eighth Light: five optical identities with distinct spatial frequency,
    // dark/light distribution and pigment response. No new texture samples,
    // geometry, draw calls or time-dependent high-frequency flashing.
    if(uFinish<.5){
      float signatureField=.5+.5*sin(t*(4.0+2.0*sin(uPhase*3.17))+w*3.1+vSheet*.72+uPhase);
      float quiet=smoothstep(.18,.75,signatureField);
      if(uFamily<.5){
        // Iridescent translucent membranes, soft torn edges.
        colour=mix(colour*.55,colour+mix(uAccent,uRim,spectral)*.19,quiet);
        alpha*=.74+.26*quiet;
      }else if(uFamily<1.5){
        // Conductive braid: discontinuous counter-flowing channels.
        float counter=pow(.5+.5*cos(t*14.0+w*7.0+uPhase-vSheet*1.8),6.0);
        colour=colour*(.66+.34*volumeLight)+mix(uBody,uRim,.42)*counter*(.12+.25*quiet);
      }else if(uFamily<2.5){
        // Pounamu-like cloudy mineral depth, not a polished metallic shell.
        colour=mix(colour*.72,uBody*(.20+.50*volumeLight),quiet*.64);
        colour+=mix(uAccent,uRim,.28)*inclusion*.13+uBody*softSpec*.18;
      }else if(uFamily<3.5){
        // Dark fracture plates, isolated luminous seams.
        colour*=.45+.55*quiet;
        colour+=mix(uBody,uAccent,.38)*glint*quiet*.21;
      }else{
        // Ink suspended in a dark fluid: broad pools, sparse pigment islands.
        colour=mix(colour*.42,colour+uBody*.12,quiet*quiet);
        colour+=uAccent*inclusion*(1.0-fresnel)*.13;
      }
      // A restrained common identity floor prevents dark colours vanishing.
      colour+=uBody*.045;
    }
    // Selection, kept marks and resonance remain readable after finish shading.
    colour += uRim*(uResonance*.13+uFocus*.10)*(.35+.65*fresnel);
    colour += vec3(1.0,.72,.32)*uKept*keptMarks*edge*.18;
    gl_FragColor = vec4(colour,clamp(alpha,0.0,1.0));
    #include <colorspace_fragment>
  }
`;


// Dedicated low-cost fragment path. Same family IDs, palette, four finishes,
// selection and translucency; fewer procedural fields than the full shader.
// No texture fetches, new geometry, additional pass or high-frequency motion.
export const batteryOrbFragment = `
  varying vec2 vUv;
  varying float vSheet;
  varying vec3 vN;
  varying vec3 vView;
  uniform vec3 uBody;
  uniform vec3 uRim;
  uniform vec3 uAccent;
  uniform float uTime;
  uniform float uPhase;
  uniform float uLucid;
  uniform float uFocus;
  uniform float uFamily;
  uniform float uKept;
  uniform float uResonance;
  uniform float uFinish;
  void main(){
    float t=vUv.x,w=2.0*vUv.y-1.0;
    vec3 n=normalize(vN+vec3(0.0,0.0,.001));
    if(!gl_FrontFacing)n=-n;
    vec3 v=normalize(vView+vec3(0.0,0.0,.0001));
    float face=clamp(dot(n,vec3(-.49,.40,.77)),0.0,1.0);
    float rim=1.0-clamp(abs(dot(n,v)),0.0,1.0);
    rim*=rim;
    float edge=smoothstep(.72,1.0,abs(w));
    float field=sin(t*12.0+w*5.0+uPhase+vSheet);
    float soft=.5+.5*field;
    float trace=1.0-smoothstep(.035,.32,abs(field));
    vec3 pigment=mix(uBody,uAccent,.24);
    vec3 colour;
    float alpha=1.0;
    if(uFamily<.5){
      colour=mix(uBody*.07,mix(uAccent,uRim,soft)*.48,smoothstep(.12,.85,soft))+uRim*rim*.20;
      alpha=.28+.42*soft+.18*rim+.10*uFocus;
    }else if(uFamily<1.5){
      float braid=.5+.5*cos(t*15.0-w*8.0+uPhase+vSheet);
      colour=uBody*(.075+.14*face)+mix(uAccent,uRim,.4)*braid*braid*braid*.55;
    }else if(uFamily<2.5){
      colour=mix(uBody*.10,pigment*.58,soft)*(.55+.45*face)+uAccent*trace*.08;
    }else if(uFamily<3.5){
      colour=uBody*(.065+.20*face)+uAccent*trace*.42;
    }else{
      colour=mix(uBody*.045,pigment*.44,soft*soft)+uRim*trace*soft*.11;
    }
    if(uFinish>.5&&uFinish<1.5){
      float facet=floor(min(.999,face)*5.0)*.25;
      colour=uBody*(.06+.39*facet)+mix(uRim,vec3(.84,.94,1.0),.55)*rim*.80+uAccent*trace*.24;
      alpha=mix(alpha,1.0,.5);
    }else if(uFinish>1.5&&uFinish<2.5){
      colour=uBody*(.04+.13*soft)+mix(uAccent,uRim,.72)*(.13+.54*rim+.20*soft*soft);
      if(uFamily<.5)alpha=.24+.44*soft+.18*rim;
    }else if(uFinish>2.5){
      colour=uBody*(.04+.13*face)+uRim*rim*.36+mix(vec3(.85,.12,.018),vec3(1.0,.64,.12),soft)*trace*.83;
      alpha=mix(alpha,1.0,.4);
    }
    float pulse=.75+.25*cos(t*5.0-uTime*.25+uPhase);
    colour+=uBody*.055+uRim*(.10*rim+.08*edge*pulse+.15*uFocus+.18*uResonance);
    colour+=vec3(1.0,.72,.32)*uKept*edge*trace*.38;
    colour+=vec3(1.0,.85,.55)*uLucid*trace*.045;
    gl_FragColor=vec4(colour,clamp(alpha,0.0,1.0));
    #include <colorspace_fragment>
  }
`;

// The same shallow arc is used for the line vertices and their travelling pulses.
export function threadLift(length: number, progress: number) {
  return 4 * progress * (1 - progress) * Math.min(length * 0.075, 0.42);
}

// Static overview batches retain the exact family shader and per-ID palette.
const batchVaryings=`varying vec3 vBody; varying vec3 vRim; varying vec3 vAccent; varying vec4 vMeta;`;
export const batchOrbVertex=orbVertex.replace('attribute float sheet;',`attribute float sheet; attribute vec3 aBody; attribute vec3 aRim; attribute vec3 aAccent; attribute vec4 aMeta; ${batchVaryings}`).replace('vUv = uv;','vBody=aBody; vRim=aRim; vAccent=aAccent; vMeta=aMeta; vUv = uv;');
const toBatchFragment=(source:string)=>source.replace('uniform vec3 uBody;',batchVaryings+'\n#define uBody vBody').replace('uniform vec3 uRim;','#define uRim vRim').replace('uniform vec3 uAccent;','#define uAccent vAccent').replace('uniform float uPhase;','#define uPhase vMeta.x').replace('uniform float uLucid;','#define uLucid vMeta.y').replace('uniform float uFamily;','#define uFamily vMeta.z').replace('uniform float uKept;','#define uKept vMeta.w');

export const batchOrbFragment=toBatchFragment(orbFragment);
export const batteryBatchOrbFragment=toBatchFragment(batteryOrbFragment);



// Only the individually mounted, full-detail sculpture uses this shader.
// Rigid rotation per sheet keeps crystal faces, UV seams and hit radius intact.
export const livingOrbVertex = `
  attribute float sheet;
  uniform float uTime, uPhase, uFamily, uLife;
  varying vec2 vUv;
  varying float vSheet;
  varying vec3 vN;
  varying vec3 vView;
  void main() {
    vUv = uv;
    vSheet = sheet;
    vec3 p = position;
    vec3 n = normal;
    if (uLife > 0.0) {
      float beat = uPhase + uTime * .81;
      float side = mod(sheet,2.0)*2.0-1.0;
      vec3 axis;
      float angle;
      if (uFamily < .5) {
        // Counter-fold the two membranes around their spine.
        axis = vec3(0.,1.,0.);
        angle = sheet < 1.5 ? side*.28*sin(beat) : 0.;
      } else if (uFamily < 1.5) {
        axis = vec3(0.,0.,1.);
        angle = .24*sin(beat*1.3+sheet*2.094395);
      } else if (uFamily < 2.5) {
        // A stationary heart surrounded by successively turning facets.
        axis = vec3(0.,1.,0.);
        angle = sheet < .5 ? 0. : .21*sin(beat*.77-sheet*.88);
      } else if (uFamily < 3.5) {
        axis = vec3(1.,0.,0.);
        angle = side*.18*sin(beat*.66+sheet*.31);
      } else {
        axis = vec3(0.,0.,1.);
        angle = .31*sin(beat*.93-sheet*.72);
      }
      float c = cos(angle*uLife), s = sin(angle*uLife);
      p = p*c + cross(axis,p)*s + axis*dot(axis,p)*(1.-c);
      n = n*c + cross(axis,n)*s + axis*dot(axis,n)*(1.-c);
    }
    vN = normalMatrix * n;
    vec4 mv = modelViewMatrix * vec4(p,1.);
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;
