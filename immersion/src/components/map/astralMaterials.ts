// Shared GLSL keeps the Expo GL and browser renderers visually identical.
// The orb lighting runs on vertices; its colour needs no texture or post-processing.
export const orbVertex = `
  varying vec3 vColour;
  uniform vec3 uBody;
  uniform vec3 uRim;

  void main() {
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    vec3 n = normalize(normalMatrix * normal);
    vec3 view = normalize(-eye.xyz);
    float facing = clamp(dot(n, view), 0.0, 1.0);
    float lit = max(dot(n, normalize(vec3(-.65,.7,.55))), 0.0);
    float rim = pow(1.0 - facing, 2.2);
    float glint = pow(max(dot(n, normalize(vec3(-.32,.44,.84))), 0.0), 28.0);
    float cloud = sin(position.y * 9.0 + 1.7 * sin(position.x * 4.0 + position.z * 2.0));
    vColour = uBody * (.12 + .81 * lit + .05 * cloud) + uRim * (.15 * lit + .8 * rim) + vec3(.8) * glint;
    gl_Position = projectionMatrix * eye;
  }
`;

export const orbFragment = `
  varying vec3 vColour;
  void main() {
    gl_FragColor = vec4(vColour, 1.0);
    #include <colorspace_fragment>
  }
`;

// The same shallow arc is used for the line vertices and their travelling pulses.
export function threadLift(length: number, progress: number) {
  return 4 * progress * (1 - progress) * Math.min(length * 0.075, 0.42);
}
