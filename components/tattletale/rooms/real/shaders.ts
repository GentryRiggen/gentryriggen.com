/**
 * The room's one surface shader. Light comes ready-made (a lightmap, a colour
 * per vertex, or the grid of light in the air); this puts it on real materials,
 * adds reflections of the room itself, and lets loose things cast shadows into
 * light that was worked out without them.
 */

export const LIGHTS = 8;
/** How many of the fairy lights loose things can feel one by one. */
export const SPARKS = 20;

const ENV = /* glsl */ `
  #define ENVMAP_TYPE_CUBE_UV
  #define CUBEUV_TEXEL_WIDTH uCubeUv.x
  #define CUBEUV_TEXEL_HEIGHT uCubeUv.y
  #define CUBEUV_MAX_MIP uCubeUv.z
  uniform vec3 uCubeUv;
  #include <cube_uv_reflection_fragment>
`;

const COMMON = /* glsl */ `
  #define saturate(a) clamp(a, 0.0, 1.0)
  #define PI 3.141592653589793
  precision highp sampler3D;
  precision highp sampler2DShadow;
  float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
  float pow2(float x) { return x * x; }
`;

/** Light in the air: four volumes, each (mean, x, y, z). */
const AIR = /* glsl */ `
  uniform sampler3D uAirR, uAirG, uAirB, uAirF, uAirL;
  uniform vec3 uAirLo, uAirHi, uAirN;
  vec3 airAt(vec3 p) {
    vec3 t = saturate((p - uAirLo) / (uAirHi - uAirLo));
    return (t * (uAirN - 1.0) + 0.5) / uAirN;
  }
  float from(vec4 a, vec3 n) { return max(a.x + dot(a.yzw, n), a.x * 0.12); }
`;

export const vertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vP;
  varying vec3 vN;
  #ifdef LIT_MAP
    attribute vec2 uv1;
    varying vec2 vUv1;
  #endif
  #ifdef LIT_VERTEX
    attribute vec4 color;
    varying vec4 vLight;
    uniform vec2 uRange;
  #endif
  void main() {
    vUv = uv;
    #ifdef LIT_MAP
      vUv1 = uv1;
    #endif
    #ifdef LIT_VERTEX
      vLight = color * color * color * vec4(vec3(uRange.x), uRange.y);
    #endif
    vec4 w = modelMatrix * vec4(position, 1.0);
    vP = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

export const fragment = /* glsl */ `
  ${COMMON}
  ${ENV}
  ${AIR}
  varying vec2 vUv;
  varying vec3 vP;
  varying vec3 vN;
  uniform vec3 uColor;
  uniform float uRough, uMetal, uBump, uRoughMul, uGain;
  uniform vec2 uBumpRepeat;
  #ifdef HAS_MAP
    uniform sampler2D uMap;
  #endif
  #ifdef HAS_NORMAL
    uniform sampler2D uNormal;
  #endif
  #ifdef HAS_ORM
    uniform sampler2D uOrm;
  #endif
  #ifdef LIT_MAP
    uniform sampler2D uLight;
    uniform vec2 uRange;
    varying vec2 vUv1;
  #endif
  #ifdef LIT_VERTEX
    varying vec4 vLight;
  #endif
  uniform sampler2D uEnv;
  uniform vec3 uEnvAt, uBoxLo, uBoxHi;
  uniform vec4 uEnvSh[4];
  uniform float uFlicker;
  uniform vec3 uFireTint, uFill;

  uniform mat4 uShadowM[${LIGHTS}];
  uniform vec4 uShadowAt[${LIGHTS}]; // place, and how far down it only shines
  uniform vec4 uShadowPower[${LIGHTS}]; // colour, and 1 for the moon
  uniform sampler2DShadow uShadow, uStill;

  #ifdef LIT_AIR
    uniform vec4 uSparks[${SPARKS}];
  #endif

  vec3 bump(vec3 n) {
    #ifdef HAS_NORMAL
      vec2 uv = vUv * uBumpRepeat;
      vec3 t = texture2D(uNormal, uv).xyz * 2.0 - 1.0;
      t.xy *= uBump;
      vec3 q0 = dFdx(vP), q1 = dFdy(vP);
      vec2 s0 = dFdx(uv), s1 = dFdy(uv);
      vec3 q1p = cross(q1, n), q0p = cross(n, q0);
      vec3 T = q1p * s0.x + q0p * s1.x;
      vec3 B = q1p * s0.y + q0p * s1.y;
      float det = max(dot(T, T), dot(B, B));
      float k = det == 0.0 ? 0.0 : inversesqrt(det);
      // Texture rows run down, green runs up.
      return normalize(T * (t.x * k) - B * (t.y * k) + n * t.z);
    #else
      return n;
    #endif
  }

  float tap(vec3 c, vec2 o, vec4 tile) {
    vec2 q = clamp(c.xy + o, tile.xy, tile.zw);
    return texture(uShadow, vec3(q, c.z));
  }

  /** How much of the ready-made light a loose thing takes away here. */
  vec3 shade(vec3 E, vec3 p, vec3 n) {
    float total = lum(E) + 1e-4;
    float keep = 1.0;
    for (int i = 0; i < ${LIGHTS}; i++) {
      vec4 at = uShadowAt[i], pw = uShadowPower[i];
      vec3 L = pw.w > 0.5 ? at.xyz : at.xyz - p;
      float d2 = dot(L, L);
      vec3 l = L * inversesqrt(d2);
      float nl = saturate(dot(n, l));
      float e = lum(pw.rgb) * nl / (pw.w > 0.5 ? 1.0 : d2);
      if (pw.w < 0.5 && at.w > 0.0) e *= smoothstep(at.w - 0.12, at.w + 0.08, l.y);
      float share = min(e / total, 0.9);
      if (share < 0.04) continue;
      vec4 c = uShadowM[i] * vec4(p + n * (0.007 + 0.009 * sqrt(d2)), 1.0);
      if (c.w <= 0.0) continue;
      vec3 q = c.xyz / c.w;
      if (any(lessThan(q, vec3(-1.0))) || any(greaterThan(q, vec3(1.0)))) continue;
      vec2 cell = vec2(mod(float(i), 4.0), floor(float(i) / 4.0));
      vec3 s = vec3((q.xy * 0.5 + 0.5 + cell) * vec2(0.25, 0.5), q.z * 0.5 + 0.5 - 0.0012);
      vec4 tile = vec4(cell * vec2(0.25, 0.5) + 0.001, (cell + 1.0) * vec2(0.25, 0.5) - 0.001);
      // Nothing to take away where the room itself already shuts this lamp out.
      share *= texture(uStill, vec3(clamp(s.xy, tile.xy, tile.zw), s.z - 0.0008));
      if (share < 0.02) continue;
      vec2 o = vec2(1.0 / 2048.0, 1.0 / 1024.0) * 1.35;
      float lit = (tap(s, o * vec2(-1.0, -0.4), tile) + tap(s, o * vec2(0.4, -1.0), tile) +
        tap(s, o * vec2(1.0, 0.4), tile) + tap(s, o * vec2(-0.4, 1.0), tile) + tap(s, vec2(0.0), tile)) * 0.2;
      keep *= 1.0 - share * (1.0 - lit);
    }
    return E * keep;
  }

  void main() {
    vec4 base = vec4(uColor, 1.0);
    #ifdef HAS_MAP
      base *= texture2D(uMap, vUv);
    #endif
    #ifdef CUTOUT
      if (base.a < 0.45) discard;
    #endif
    float rough = uRough, metal = uMetal, ao = 1.0;
    #ifdef HAS_ORM
      vec3 orm = texture2D(uOrm, vUv).rgb;
      ao = orm.r;
      rough = orm.g * uRoughMul;
      metal = orm.b;
    #endif
    rough = clamp(rough, 0.045, 1.0);
    vec3 ng = normalize(vN);
    vec3 v = normalize(cameraPosition - vP);
    if (!gl_FrontFacing) ng = -ng;
    vec3 n = bump(ng);

    vec3 E;
    float F;
    #if defined(LIT_MAP)
      vec4 lm = texture2D(uLight, vUv1);
      lm = lm * lm * lm;
      E = lm.rgb * uRange.x;
      F = lm.a * uRange.y;
    #elif defined(LIT_VERTEX)
      E = vLight.rgb;
      F = vLight.a;
    #else
      vec3 a = airAt(vP + ng * 0.06);
      vec4 R = texture(uAirR, a), G = texture(uAirG, a), B = texture(uAirB, a), K = texture(uAirF, a);
      E = vec3(from(R, n), from(G, n), from(B, n));
      F = from(K, n);
    #endif
    vec4 L = texture(uAirL, airAt(vP + ng * 0.12));
    #if defined(LIT_MAP) || defined(LIT_VERTEX)
      #ifdef HAS_NORMAL
        // Bumps catch the light from where it mostly comes from in this corner.
        float k = clamp(from(L, n) / max(from(L, ng), 1e-4), 0.35, 2.2);
        E *= k;
        F *= k;
      #endif
    #endif
    E += uFireTint * F * uFlicker;
    E = shade(E, vP, ng);
    E += uFill * (0.7 + 0.5 * n.y + 0.45 * n.z);
    E *= mix(1.0, ao, 0.85);

    vec3 albedo = base.rgb * (1.0 - metal);
    vec3 f0 = mix(vec3(0.04), base.rgb, metal);
    float nv = saturate(dot(n, v)) + 1e-4;

    #ifdef MATTE
      // Paper, plaster and wool hardly shine: the room's average does.
      vec3 seen = vec3(1.0, 0.72, 0.5) * (L.x / PI) * clamp(lum(E) / max(L.x, 1e-3), 0.0, 1.4);
    #else
    // The room reflected in itself, bent to the walls it really hits.
    vec3 r = reflect(-v, n);
    r = normalize(mix(r, n, pow2(pow2(rough))));
    vec3 inv = 1.0 / (r + vec3(equal(r, vec3(0.0))) * 1e-5);
    vec3 far = max((uBoxLo - vP) * inv, (uBoxHi - vP) * inv);
    float dist = min(min(far.x, far.y), far.z);
    vec3 bent = vP + r * max(dist, 0.05) - uEnvAt;
    vec3 q = mix(normalize(bent), r, saturate(-vP.x * 4.0));
    vec3 seen = textureCubeUV(uEnv, q, rough).rgb;
    // One picture serves the whole room, so dim it where the room is dim.
    // How light the air is here says how much; how much less this spot gets than
    // the air before it says what is tucked away.
    float open = clamp(L.x / uEnvSh[0].x, 0.04, 2.2);
    float tucked = clamp(lum(E) / max(from(L, ng), 1e-3), 0.0, 1.4);
    seen *= mix(mix(1.0, open, 0.6) * sqrt(tucked * 0.8 + 0.2), open * tucked, rough);
    #endif
    vec4 c0 = vec4(-1.0, -0.0275, -0.572, 0.022), c1 = vec4(1.0, 0.0425, 1.04, -0.04);
    vec4 rr = rough * c0 + c1;
    float a004 = min(rr.x * rr.x, exp2(-9.28 * nv)) * rr.x + rr.y;
    vec2 ab = vec2(-1.04, 1.04) * a004 + rr.zw;
    vec3 spec = seen * (f0 * ab.x + ab.y) * ao;

    #ifdef LIT_AIR
      // The grid of light is too coarse for tiny lamps a hand away.
      vec3 near = vec3(0.0), glint = vec3(0.0);
      float a2 = pow2(max(rough * rough, 0.02));
      for (int i = 0; i < ${SPARKS}; i++) {
        vec3 l = uSparks[i].xyz - vP;
        float d2 = dot(l, l);
        if (d2 > 0.3 || uSparks[i].w == 0.0) continue;
        l *= inversesqrt(d2);
        float nl = saturate(dot(n, l));
        float e = uSparks[i].w * nl / (d2 + 0.0006) * smoothstep(0.3, 0.1, d2);
        vec3 hv = normalize(l + v);
        float nh = saturate(dot(n, hv));
        near += e;
        glint += e * a2 / (PI * pow2(nh * nh * (a2 - 1.0) + 1.0)) * 0.25;
      }
      const vec3 SPARK = vec3(1.0, 0.58, 0.25);
      E += near * SPARK;
      spec += min(glint * SPARK, 4.0) * (f0 + 0.02) * 3.0;
      spec = min(spec, vec3(2.5));
    #endif

    vec3 color = albedo * E / PI + spec;
    #ifdef SHEEN
      // Velvet and wool are brightest at a glance.
      color += base.rgb * E * pow(1.0 - nv, 3.0) * 0.16;
    #endif
    gl_FragColor = vec4(min(color * uGain, vec3(24.0)), 1.0);
  }
`;

/** Dust turning in the moonlight. */
export const dustVertex = /* glsl */ `
  attribute float seed;
  uniform vec3 uMoonDir;
  uniform float uTime, uPx;
  varying float vGlow;
  float pane(vec3 p, vec3 m) {
    float t = (6.1 - p.x) / m.x;
    vec2 w = p.yz + m.yz * t;
    vec2 a = smoothstep(vec2(0.74, 1.99), vec2(0.9, 2.15), w) * (1.0 - smoothstep(vec2(2.1, 2.95), vec2(2.3, 3.15), w));
    return a.x * a.y;
  }
  void main() {
    float t = uTime * 0.05;
    vec3 p = position + 0.14 * vec3(sin(t * 3.1 + seed * 40.0), sin(t * 2.3 + seed * 71.0) * 0.8, cos(t * 2.7 + seed * 23.0));
    vec4 v = viewMatrix * vec4(p, 1.0);
    float wink = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (0.5 + seed) + seed * 90.0), 3.0);
    vGlow = pane(p, uMoonDir) * wink * smoothstep(0.25, 0.9, -v.z);
    gl_Position = projectionMatrix * v;
    gl_PointSize = clamp(uPx * 0.0032 * (0.6 + seed * 0.8) / -v.z, 1.5, 7.0);
  }
`;
export const dustFragment = /* glsl */ `
  precision highp float;
  varying float vGlow;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(0.55, 0.72, 1.0) * vGlow * smoothstep(1.0, 0.0, d) * 0.42, 0.0);
  }
`;

/** A thread of steam off Gran's tea. */
export const steamFragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    vec2 p = vec2(vUv.x * 2.0 - 1.0, clamp(vUv.y, 0.0, 1.0));
    float t = uTime * 0.32;
    p.x += (noise(vec2(p.y * 2.2 - t, 3.0)) - 0.5) * 1.1 * p.y + (noise(vec2(p.y * 5.0 - t * 2.1, 8.0)) - 0.5) * 0.35 * p.y;
    float w = 0.13 + 0.34 * p.y;
    float a = exp(-p.x * p.x / (w * w)) * smoothstep(0.0, 0.16, p.y) * pow(1.0 - p.y, 1.6);
    a *= 0.35 + 0.9 * noise(vec2(p.x * 3.0 + 4.0, p.y * 3.4 - t * 2.4));
    gl_FragColor = vec4(vec3(0.50, 0.47, 0.50) * a * 0.085, 0.0);
  }
`;

/** Where the house is cut open: a plain dark face, a little lighter on top. */
export const cutFragment = /* glsl */ `
  ${COMMON}
  varying vec3 vP;
  varying vec3 vN;
  void main() {
    vec3 n = normalize(vN);
    vec3 c = mix(vec3(0.0075, 0.0065, 0.0075), vec3(0.030, 0.0245, 0.0215), smoothstep(0.2, 0.9, n.y));
    c *= 1.0 + 0.25 * smoothstep(-0.2, 2.7, vP.y);
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** Lampshades, painted glass, the garden outside. */
export const glowFragment = /* glsl */ `
  ${COMMON}
  varying vec2 vUv;
  varying vec3 vP;
  varying vec3 vN;
  uniform vec3 uColor;
  uniform float uPower;
  #ifdef HAS_MAP
    uniform sampler2D uMap;
  #endif
  #ifdef SHADE
    uniform vec4 uBulbs[3];
  #endif
  void main() {
    vec3 c = uColor;
    #ifdef HAS_MAP
      c *= texture2D(uMap, vUv).rgb;
    #endif
    #ifdef SHADE
      // Cloth in front of a bulb: hottest beside it, darker at the rims and folds.
      float g = 0.0;
      for (int i = 0; i < 3; i++) {
        float d = distance(vP, uBulbs[i].xyz) / uBulbs[i].w;
        g += exp(-d * d * 1.5) * 1.9;
      }
      vec3 v = normalize(cameraPosition - vP);
      float f = abs(dot(normalize(vN), v));
      c *= (0.34 + g) * (0.62 + 0.38 * f);
      c = mix(c, c * vec3(1.0, 0.86, 0.66), smoothstep(0.9, 0.2, g));
    #endif
    gl_FragColor = vec4(c * uPower, 1.0);
  }
`;

export const emberFragment = /* glsl */ `
  ${COMMON}
  varying vec2 vUv;
  varying vec3 vP;
  uniform float uTime, uFlicker;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    vec2 p = vP.xz * 46.0;
    float n = noise(p) * 0.6 + noise(p * 2.3) * 0.4;
    float beat = noise(p * 0.35 + uTime * 0.35);
    float heat = smoothstep(0.3, 0.85, n) * (0.35 + 0.95 * beat) * uFlicker;
    vec3 c = mix(vec3(0.05, 0.008, 0.002), vec3(1.0, 0.2, 0.025), smoothstep(0.0, 0.45, heat));
    c = mix(c, vec3(1.0, 0.55, 0.16), smoothstep(0.45, 1.0, heat));
    gl_FragColor = vec4(c * (0.25 + heat * 9.0), 1.0);
  }
`;

/** Low flames on a card that turns to face you. */
export const flameVertex = /* glsl */ `
  varying vec2 vUv;
  uniform vec3 uAt;
  uniform vec2 uSize;
  void main() {
    vUv = uv;
    vec3 to = normalize(vec3(cameraPosition.x - uAt.x, 0.0, cameraPosition.z - uAt.z));
    vec3 side = vec3(to.z, 0.0, -to.x);
    vec3 p = uAt + side * position.x * uSize.x + vec3(0.0, (position.y + 0.5) * uSize.y, 0.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
export const flameFragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime, uSeed, uFlicker;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 3.1) * 0.3 + noise(p * 4.3 + 7.7) * 0.15; }
  void main() {
    vec2 p = vec2(vUv.x * 2.0 - 1.0, clamp(vUv.y, 0.0, 1.0));
    float t = uTime * 0.9 + uSeed * 17.0;
    p.x += (fbm(vec2(p.x * 1.3 + uSeed, p.y * 1.6 - t * 1.1)) - 0.5) * 0.75 * p.y;
    float tongues = 0.30 + 0.62 * noise(vec2(p.x * 2.6 + uSeed * 9.0, t * 0.8));
    float edge = (1.0 - p.x * p.x);
    float body = fbm(vec2(p.x * 3.2, p.y * 2.2 - t * 1.9));
    float f = tongues * edge * (0.75 + 0.5 * body) - p.y;
    f = smoothstep(0.0, 0.34, f) * smoothstep(0.0, 0.07, p.y);
    vec3 c = mix(vec3(1.0, 0.16, 0.015), vec3(1.0, 0.5, 0.11), smoothstep(0.15, 0.7, f));
    c = mix(c, vec3(1.0, 0.8, 0.42), smoothstep(0.72, 1.0, f) * (1.0 - p.y));
    gl_FragColor = vec4(c * f * 5.0 * uFlicker, 0.0);
  }
`;
