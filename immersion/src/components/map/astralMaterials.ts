// Single opaque, double-sided membrane material. Seams, riblets and travelling
// light share one draw call with the body; no texture reads or bloom pass.
export const orbVertex = `
  attribute float sheet;
  varying vec2 vUv;
  varying float vSheet;
  varying vec3 vN;
  void main() {
    vUv = uv;
    vSheet = sheet;
    vN = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const orbFragment = `
  varying vec2 vUv;
  varying float vSheet;
  varying vec3 vN;
  uniform vec3 uBody;
  uniform vec3 uRim;
  uniform vec3 uAccent;
  uniform float uTime;
  uniform float uPhase;
  uniform float uLucid;
  uniform float uFocus;
  void main() {
    float t = vUv.x;
    float w = 2.0 * vUv.y - 1.0;
    vec3 n = normalize(vN + vec3(0.0,0.0,.001));
    if (n.z < 0.0) n = -n;
    float face = clamp(dot(n, normalize(vec3(-.55,.45,.85))),0.0,1.0);
    float ribs = .5 + .5*cos(t*68.0 + 6.5*abs(w) + 1.5*sin(t*7.0+uPhase));
    float light = .24 + .55*face + .22*ribs*face;
    vec3 colour = mix(uBody, uAccent, .32*smoothstep(.36,.98,t) + .12*mod(vSheet,2.0)) * light;
    float edge = smoothstep(.74,1.0,abs(w));
    float seam = 1.0-smoothstep(.015,.19,abs(w));
    float window = sin(t*3.14159);
    float pulse = .5+.5*cos(t*7.0-uTime*.56+uPhase+vSheet);
    vec3 filament = mix(uRim, vec3(1.0,.85,.55), uLucid*.45);
    colour += uRim*edge*(.27+.38*face);
    colour += filament*seam*(.48+.70*window*pulse+.3*uFocus);
    gl_FragColor = vec4(colour,1.0);
    #include <colorspace_fragment>
  }
`;

// The same shallow arc is used for the line vertices and their travelling pulses.
export function threadLift(length: number, progress: number) {
  return 4 * progress * (1 - progress) * Math.min(length * 0.075, 0.42);
}
