/**
 * Rock, for the ground's shader. Rock can't be dug, so it has to look like
 * nothing else from any distance: laid down in beds, split by cracks, with
 * hard edges that catch the light. Needs FIELD, LIGHT and STRATA.
 */
export const ROCK = /* glsl */ `
struct Rock { vec3 c; float high; };
/** \`is7\`: the banded red rock of the canyon. \`tall\`: how much height one dot covers. */
Rock rockAt(vec3 p, vec3 n, int sort2, vec4 big, vec4 mid, vec4 small, float afar, float tall) {
  bool is7 = sort2 == 7;
  // Lava gone cold: black-brown, in tongues that lie over each other.
  bool is3 = sort2 == 3;
  vec3 base = uPal[sort2];
  float wall = 1.0 - smoothstep(0.5, 0.86, n.y);
  // The beds: none quite level, none as thick as the next.
  float lie = p.y + 0.9 * sin(p.x * 0.05 + 0.6) + 0.7 * sin(p.z * 0.06 + p.x * 0.02) + (big.r - 0.5) * 2.2 + (mid.g - 0.5) * 0.5;
  float bed = lie * (is7 ? 0.62 : 0.74);
  float id = floor(bed);
  float into = fract(bed);
  float tone = fract(sin(id * 12.9898) * 43758.5453);
  float tone2 = fract(tone * 7.31);
  // Nearly all of it is either wall or top: only the one it is is worked out.
  float lip = 1.0;
  float split3 = 0.0;
  vec3 side = base;
  if (wall > 0.0) {
    // Each stands out by its own much; a dark line under every lip.
    lip = lipOf(into, 0.16, 0.1, tall * (is7 ? 0.62 : 0.74));
    side = base * (0.62 + 0.5 * tone);
    if (is7) {
      // Cream, ochre and wine-red, as wind and an old sea left them.
      side = mix(base * vec3(0.98, 0.86, 0.84) * (0.7 + 0.35 * tone), uSand * vec3(1.02, 0.8, 0.62), smoothstep(0.66, 0.74, tone2) * 0.72);
      side = mix(side, base * vec3(0.62, 0.42, 0.44), smoothstep(0.3, 0.22, tone2) * 0.6);
    } else side *= mix(vec3(0.94, 0.98, 1.06), vec3(1.14, 1.0, 0.84), tone2);
    side *= mix(0.42, 1.0, lip);
    side *= 1.0 + 0.1 * sin(lie * 11.0 + big.g * 6.0) * step(0.4, tone) * (1.0 - afar);
    // Splits run down a wall too, straighter.
    vec2 along = vec2(p.x + p.z, p.y);
    float down = texture2D(tNoise, along * vec2(0.075, 0.012) + 0.2).a;
    split3 = smoothstep(0.8, 0.98, down) * (0.55 + 0.45 * tone) * mix(1.0, 0.45, afar) * smoothstep(0.4, 0.6, mid.b * 0.5 + big.g * 0.5);
    // Old lava runs, it doesn't lie in blocks.
    if (is3) split3 *= 0.3;
  }
  float split = 0.0;
  float split2 = 0.0;
  float step1 = 0.0;
  float brow = 0.0;
  vec3 flat1 = base;
  if (wall < 1.0) {
    // On top it lies bare: worn plates in low steps, split here and there. A
    // crack is wide in one place, a hair in the next, and most of them end.
    vec2 bend = (mid.rg - 0.5) * 0.09 + (small.rg - 0.5) * 0.022;
    vec4 net = texture2D(tNoise, p.xz * vec2(0.021, 0.029) + bend);
    vec4 net2 = texture2D(tNoise, p.zx * 0.083 + 0.4 + bend * 0.7);
    float gap = smoothstep(0.38, 0.62, mid.g * 0.6 + big.b * 0.4);
    split = smoothstep(0.93 - 0.14 * gap, 1.0, net.a) * (0.25 + 0.75 * gap);
    split2 = smoothstep(0.88, 1.0, net2.a) * smoothstep(0.5, 0.62, small.r * 0.4 + mid.r * 0.6) * mix(1.0, 0.3, afar);
    // The steps: contours of a slow noise.
    float shelf = (net.r * 0.7 + mid.r * 0.3) * 6.0 + p.y * 0.35;
    step1 = fract(shelf);
    float plate = fract(sin(floor(shelf) * 7.13) * 43758.5453);
    brow = smoothstep(0.0, 0.09, step1);
    flat1 = base * (is7 ? vec3(1.1, 0.98, 0.94) : vec3(1.02, 1.04, 1.06)) * (0.8 + 0.24 * plate + 0.2 * net.g + 0.26 * (small.b - 0.5) + 0.2 * (small.g - 0.5));
    flat1 *= mix(0.68, 1.0, brow) * (1.0 + 0.12 * smoothstep(0.75, 1.0, step1));
    // Lichen, or dust the wind left.
    flat1 = mix(flat1, is7 ? uSand * vec3(1.0, 0.82, 0.68) : mix(uSand, uGrass, 0.35) * 0.95, smoothstep(is7 ? 0.42 : 0.56, is7 ? 0.62 : 0.74, big.g * 0.6 + mid.r * 0.4) * (is3 ? 0.12 : is7 ? 0.62 : 0.42));
  }
  float cracks = mix(max(split, split2 * 0.7), split3, wall);
  vec3 c = mix(flat1, side, wall);
  c *= 1.0 - (is7 ? 0.42 : 0.55) * cracks;
  if (is3) c = mix(c, base * vec3(0.46, 0.43, 0.44), smoothstep(0.45, 0.7, mid.r * 0.6 + big.b * 0.4) * 0.5) + vec3(0.03, 0.012, 0.006) * smoothstep(0.55, 0.75, big.g);
  // Down again within a hand's breadth: at once, and every step had a dotted
  // black line round it.
  float rise = step1 * smoothstep(1.0, 0.86, step1);
  float high = mix((-0.2 * split - 0.08 * split2 + 0.16 * rise * brow + 0.09 * small.r) * (1.0 - 0.8 * afar), (0.34 * tone + 0.1) * lip * edgeOf(tall) - 0.2 * split3 * (1.0 - 0.8 * afar), wall);
  return Rock(c * (0.9 + 0.2 * small.g), high);
}
`;
