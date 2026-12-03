// Broad, object-space markings stay legible when the orb is small. Lighting
// stays on the vertices and the surface uses no texture maps or extra passes.
export const orbVertex = `
  varying vec3 vLight;
  varying vec3 vStone;
  uniform vec3 uBody;
  uniform vec3 uRim;

  void main() {
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    vec3 n = normalize(normalMatrix * normal);
    vec3 viewDir = normalize(-eye.xyz);
    float facing = clamp(dot(n, viewDir), 0.0, 1.0);
    float lit = max(dot(n, normalize(vec3(-.65,.7,.55))), 0.0);
    float rim = pow(1.0 - facing, 2.2);
    float glint = pow(max(dot(n, normalize(vec3(-.32,.44,.84))), 0.0), 28.0);
    vLight = uBody * (.28 + .85 * lit) + uRim * (.09 * lit + .55 * rim) + vec3(.76) * glint;
    vStone = position;
    gl_Position = projectionMatrix * eye;
  }
`;

export const orbFragment = `
  varying vec3 vLight;
  varying vec3 vStone;
  uniform float uSurface;
  uniform float uPhase;
  uniform vec3 uRim;

  void main() {
    vec3 p = normalize(vStone);
    vec3 stone = vLight;
    if (uSurface < .5) {
      float band = smoothstep(-.28, .42, sin(p.y * 11.0 + 1.35 * p.x + .5 * sin(3.0 * p.z + uPhase)));
      stone = mix(vLight * .54, vLight + uRim * .28, band);
    } else if (uSurface < 1.5) {
      float fault = abs(sin(p.x * 4.6 + 1.8 * sin(3.0 * p.y + uPhase) + 1.3 * p.z));
      float vein = 1.0 - smoothstep(.06, .25, fault);
      stone = mix(vLight * .76, vLight * .9 + uRim * .86, vein);
    } else if (uSurface < 2.5) {
      // Low-poly geometry gives this cut a visible silhouette. Its planes
      // catch the light independently of the angle of the camera.
      vec3 plane = normalize(cross(dFdx(vStone), dFdy(vStone)));
      float facing = dot(plane, normalize(vec3(-.45,.8,.39)));
      stone = vLight * (.73 + .55 * facing) + uRim * max(facing, 0.0) * .26;
    } else {
      vec3 cell = fract(p * 1.65 + vec3(.17, .31, .46)) - .5;
      float basin = length(cell);
      float pit = 1.0 - smoothstep(.29, .41, basin);
      float lip = 1.0 - smoothstep(.0, .06, abs(basin - .38));
      stone = vLight * (1.0 - .62 * pit) + uRim * lip * .27;
    }
    gl_FragColor = vec4(stone, 1.0);
    #include <colorspace_fragment>
  }
`;

// The same shallow arc is used for the line vertices and their travelling pulses.
export function threadLift(length: number, progress: number) {
  return 4 * progress * (1 - progress) * Math.min(length * 0.075, 0.42);
}
