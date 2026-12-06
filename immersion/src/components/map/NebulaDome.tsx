import { useMemo } from 'react';
import { BackSide, Color } from 'three';
import { useFrame } from '@react-three/fiber/native';
import type { MapThemeDefinition } from './theme';

const vertexShader = `
  varying vec3 vPosition;
  void main() {
    vPosition = position;
    // Infinite sky: camera rotation only. Never fly outside the atmosphere.
    vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    gl_Position = clip.xyww;
  }
`;

function createFragmentShader(octaves: number): string {
  const safeOctaves = Math.max(1, Math.min(4, Math.round(octaves)));
  return `
    precision highp float;
    varying vec3 vPosition;
    uniform float uTime;
    uniform vec3 uVoid;
    uniform vec3 uPrimary;
    uniform vec3 uSecondary;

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
      float cloud = fbm(p + vec3(uTime * 0.008, -uTime * 0.004, uTime * 0.006));
      float norm=1.0-pow(.5,float(${safeOctaves}));
      cloud=cloud/max(.5,norm);
      float veil = smoothstep(0.31, 0.84, cloud);
      float band = sin(p.y * 2.8 + p.x * 1.4 + uTime * 0.01) * 0.5 + 0.5;
      vec3 nebula = mix(uPrimary, uSecondary, band);
      float latitude = p.y + .30 * p.x + .38 * sin(p.z * 2.2 + cloud * 3.0);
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
      colour *= 1.0-.33*darkLane*veil;
      gl_FragColor = vec4(colour, 1.0);
      #include <colorspace_fragment>
    }
  `;
}

interface Props {
  reduceMotion?: boolean;
  theme: MapThemeDefinition;
  nebulaOctaves: number;
  widthSegments: number;
  heightSegments: number;
}

export function NebulaDome({ reduceMotion = false, theme, nebulaOctaves, widthSegments, heightSegments }: Props) {
  const fragmentShader = useMemo(() => createFragmentShader(nebulaOctaves), [nebulaOctaves]);
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uVoid: { value: new Color(theme.voidColour) },
    uPrimary: { value: new Color(theme.primaryNebula) },
    uSecondary: { value: new Color(theme.secondaryNebula) },
  }), [theme]);
  useFrame((state) => {
    uniforms.uTime.value = reduceMotion ? 0 : state.clock.elapsedTime;
  });
  return (
    <mesh frustumCulled={false} renderOrder={-100}>
      <sphereGeometry args={[1, widthSegments, heightSegments]} />
      <shaderMaterial vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} side={BackSide} depthWrite={false} depthTest={false} />
    </mesh>
  );
}
