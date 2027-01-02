/**
 * The room's one surface shader. Light comes ready-made (a lightmap, a colour
 * per vertex, or the grid of light in the air); this puts it on real materials,
 * adds reflections of the room itself, and lets loose things cast shadows into
 * light that was worked out without them.
 */

export const LIGHTS = 10;
/** The sheet of shadows: this many pictures across and down. */
export const SHEET = [4, 3] as const;
/** Strings of fairy lights: one under the edge of every shelf. */
export const STRINGS = 12;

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

/** Light in the air: volumes, each (mean, x, y, z). */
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
  #ifdef CRAFT
    attribute vec3 color;
    attribute vec4 stuff;
    varying vec3 vColor, vOwn, vOwnNormal;
    varying vec4 vStuff;
  #endif
  #ifdef PERSON
    attribute float matter;
    varying float vMatter;
  #endif
  void main() {
    #ifdef PERSON
      vMatter = matter;
    #endif
    #ifdef CRAFT
      vColor = color;
      vStuff = stuff;
      vOwn = position;
      vOwnNormal = normal;
    #endif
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
  uniform float uFlicker;
  uniform vec3 uFireTint, uFill;

  uniform mat4 uShadowM[${LIGHTS}];
  uniform vec4 uShadowAt[${LIGHTS}]; // place, and how far down it only shines
  uniform vec4 uShadowPower[${LIGHTS}]; // colour, and 1 for the moon, 2 for the fire
  uniform sampler2DShadow uShadow, uStill;
  uniform float uOpen; // how light the air is where the reflections were taken

  #ifdef LIT_AIR
    uniform vec4 uStrings[${STRINGS}]; // from and to in x, and its y and z
    uniform vec2 uStringPower; // of a metre, and of one light
    uniform float uStringN[${STRINGS}];
  #endif
  #ifdef CRAFT
    precision highp sampler2DArray;
    uniform sampler2DArray uDetail;
    uniform mat4 modelMatrix;
    varying vec3 vColor, vOwn, vOwnNormal;
    varying vec4 vStuff;
  #endif
  #ifdef PERSON
    varying float vMatter; // 0 cloth, 1 skin, 2 a light
  #endif

  vec3 bump(vec3 n) {
    #ifdef HAS_NORMAL
      vec2 uv = vUv * uBumpRepeat;
      // Its x is in the colours and its y in the alpha (pack.mjs).
      vec3 t = vec3(texture2D(uNormal, uv).ga * 2.0 - 1.0, 0.0);
      t.z = sqrt(max(1.0 - dot(t.xy, t.xy), 0.02));
      t.xy *= uBump;
      #ifdef PERSON
        if (vMatter > 0.5) t.xy *= 0.6;
      #endif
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

  float soft(sampler2DShadow map, vec3 s, vec4 tile) {
    const vec2 o = vec2(1.0 / ${SHEET[0] * 512}.0, 1.0 / ${SHEET[1] * 512}.0) * 1.35;
    #define TAP(x, y) texture(map, vec3(clamp(s.xy + o * vec2(x, y), tile.xy, tile.zw), s.z))
    return (TAP(-1.0, -0.4) + TAP(0.4, -1.0) + TAP(1.0, 0.4) + TAP(-0.4, 1.0) + TAP(0.0, 0.0)) * 0.2;
    #undef TAP
  }

  /** Where this spot is on the sheet of shadows for that lamp; false if it isn't. */
  bool onSheet(int i, vec3 p, float far, vec3 n, out vec3 s, out vec4 tile) {
    vec4 c = uShadowM[i] * vec4(p + n * (0.007 + 0.009 * far), 1.0);
    if (c.w <= 0.0) return false;
    vec3 q = c.xyz / c.w;
    if (any(lessThan(q, vec3(-1.0))) || any(greaterThan(q, vec3(1.0)))) return false;
    const vec2 k = vec2(1.0 / ${SHEET[0]}.0, 1.0 / ${SHEET[1]}.0);
    vec2 cell = vec2(mod(float(i), ${SHEET[0]}.0), floor(float(i) / ${SHEET[0]}.0));
    s = vec3((q.xy * 0.5 + 0.5 + cell) * k, q.z * 0.5 + 0.5 - 0.0012);
    tile = vec4(cell * k + 0.001, (cell + 1.0) * k - 0.001);
    return true;
  }

  /** What of that lamp gets here, if nothing is in the way. */
  float gets(int i, vec3 p, out vec3 l, out float far) {
    vec4 at = uShadowAt[i];
    float kind = uShadowPower[i].w;
    bool isSun = kind > 0.5 && kind < 1.5;
    vec3 L = isSun ? at.xyz : at.xyz - p;
    float d2 = dot(L, L);
    far = sqrt(d2);
    l = L / far;
    float e = 1.0 / (isSun ? 1.0 : d2);
    if (!isSun && at.w > 0.0) e *= smoothstep(at.w - 0.12, at.w + 0.08, l.y);
    return e;
  }
  /** And what falls on a surface that is turned this way. */
  float falls(int i, vec3 p, vec3 n, out vec3 l, out float far) {
    float e = gets(i, p, l, far);
    return e * saturate(dot(n, l));
  }

  #ifndef LIT_AIR
  /** How much of the ready-made light a thing takes away here. */
  vec3 shade(vec3 E, vec3 p, vec3 n) {
    float total = lum(E) + 1e-4;
    float keep = 1.0;
    for (int i = 0; i < ${LIGHTS}; i++) {
      vec3 l, s;
      vec4 tile;
      float far;
      float share = min(falls(i, p, n, l, far) * lum(uShadowPower[i].rgb) / total, 0.9);
      if (share < 0.04) continue;
      if (!onSheet(i, p, far, n, s, tile)) continue;
      // Nothing to take away where the room itself already shuts this lamp out.
      share *= texture(uStill, s - vec3(0.0, 0.0, 0.0008));
      if (share < 0.02) continue;
      keep *= 1.0 - share * (1.0 - soft(uShadow, s, tile));
    }
    return E * keep;
  }
  #endif

  /** The shine of a light on this: times what falls here, it is what you see. */
  float shine(vec3 n, vec3 v, vec3 l, float a2) {
    vec3 h = normalize(l + v);
    float nh = saturate(dot(n, h)), lh = saturate(dot(l, h));
    float d = nh * nh * (a2 - 1.0) + 1.0;
    return a2 / (PI * d * d) / (4.0 * max(0.1, lh * lh) * (sqrt(a2) + 0.5));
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
    vec3 ng = normalize(vN);
    vec3 v = normalize(cameraPosition - vP);
    #ifndef ONE_SIDED
      if (!gl_FrontFacing) ng = -ng;
    #endif
    vec3 n = bump(ng);
    #ifdef CRAFT
    {
      // What is made on the workbench: its colour, and what it is made of.
      float is = floor(vStuff.x + 0.5);
      vec3 a = abs(vOwnNormal), tx, ty;
      vec2 uv;
      if (a.z >= a.x && a.z >= a.y) { uv = vOwn.xy; tx = vec3(1.0, 0.0, 0.0); ty = vec3(0.0, 1.0, 0.0); }
      else if (a.x >= a.y) { uv = vOwn.zy; tx = vec3(0.0, 0.0, 1.0); ty = vec3(0.0, 1.0, 0.0); }
      else { uv = vOwn.xz; tx = vec3(1.0, 0.0, 0.0); ty = vec3(0.0, 0.0, 1.0); }
      float scale = is < 0.5 ? 1.9 : is < 1.5 ? 0.8 : is < 2.5 ? 2.1 : is < 3.5 ? 2.6 : is < 4.5 ? 1.5 : 1.1;
      vec3 d = texture(uDetail, vec3(uv * scale, is)).rgb;
      base.rgb = vColor * (is < 1.5 ? 0.66 + d.b * 0.55 : 0.72 + d.b * 0.42);
      vec2 slope = (d.rg - 0.5) * (is < 0.5 ? 1.5 : 1.1);
      n = normalize(n + normalize(mat3(modelMatrix) * (tx * slope.x + ty * slope.y) + 1e-6) * length(slope));
      rough = vStuff.y;
      metal = vStuff.z;
    }
    #endif
    rough = clamp(rough, 0.045, 1.0);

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
    float a2 = pow2(max(rough * rough, 0.03));
    #ifdef LIT_AIR
      // The air has only what comes off the walls: this is straight from each
      // lamp, past whatever stands in the way. Yours and the room's alike.
      vec3 glint = vec3(0.0);
      #ifdef PERSON
        float skin = saturate(vMatter * 2.0 - 1.0) * saturate(3.0 - vMatter * 2.0);
      #endif
      for (int i = 0; i < ${LIGHTS}; i++) {
        vec3 l, s;
        vec4 tile;
        float far;
        float e = falls(i, vP, n, l, far);
        vec3 c = uShadowPower[i].rgb * e;
        #ifdef PERSON
          // Light goes a little way into skin, and comes out redder.
          float nl = dot(normalize(n + ng), l);
          vec3 into = max((nl + vec3(0.36, 0.14, 0.08)) / vec3(1.36, 1.14, 1.08), 0.0);
          if (skin > 0.0) c = mix(c, uShadowPower[i].rgb * gets(i, vP, l, far) * into, skin);
        #endif
        if (lum(c) < 0.004 || dot(ng, l) < -0.1) continue;
        if (!onSheet(i, vP, far, ng, s, tile)) continue;
        float lit = soft(uStill, s, tile);
        if (lit > 0.0) lit *= soft(uShadow, s, tile);
        c *= lit * smoothstep(-0.1, 0.15, dot(ng, l)) * (uShadowPower[i].w > 1.5 ? uFlicker : 1.0);
        E += c;
        glint += c * shine(n, v, l, a2);
      }
      // Strings of tiny lights: each has an exact answer, as one long lamp.
      const vec3 FAIRY = vec3(1.0, 0.58, 0.25);
      vec3 rv = reflect(-v, n);
      for (int i = 0; i < ${STRINGS}; i++) {
        vec4 g = uStrings[i];
        vec2 q = g.zw - vP.yz;
        float r2 = dot(q, q) + 2e-5;
        if (q.x < 0.0 || r2 > 0.25) continue;
        float fade = smoothstep(0.25, 0.16, r2) * smoothstep(0.0, 0.015, q.x);
        float a = g.x - vP.x, b = g.y - vP.x;
        float da = sqrt(a * a + r2), db = sqrt(b * b + r2);
        float np = dot(n.yz, q);
        float e = (np * (b / db - a / da) / r2 + n.x * (1.0 / da - 1.0 / db)) * uStringPower.x * fade;
        if (e <= 0.0) continue;
        E += FAIRY * e;
        // And in anything shiny, the one light that you would see there.
        float t = dot(q, rv.yz) / max(dot(rv.yz, rv.yz), 1e-4);
        if (t <= 0.0) continue;
        float k = clamp(floor((vP.x + t * rv.x - g.x) / (g.y - g.x) * (uStringN[i] - 1.0) + 0.5), 0.0, uStringN[i] - 1.0);
        vec3 to = vec3(g.x + (g.y - g.x) * k / (uStringN[i] - 1.0), g.zw) - vP;
        float d2 = dot(to, to);
        to *= inversesqrt(d2);
        glint += FAIRY * uStringPower.y * saturate(dot(n, to)) / d2 * fade * shine(n, v, to, a2);
      }
    #else
      E = shade(E, vP, ng);
    #endif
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
    float open = clamp(L.x / uOpen, 0.04, 2.2);
    float tucked = clamp(lum(E) / max(from(L, ng), 1e-3), 0.0, 1.4);
    seen *= mix(mix(1.0, open, 0.6) * sqrt(tucked * 0.8 + 0.2), open * tucked, rough);
    #endif
    vec4 c0 = vec4(-1.0, -0.0275, -0.572, 0.022), c1 = vec4(1.0, 0.0425, 1.04, -0.04);
    vec4 rr = rough * c0 + c1;
    float a004 = min(rr.x * rr.x, exp2(-9.28 * nv)) * rr.x + rr.y;
    vec2 ab = vec2(-1.04, 1.04) * a004 + rr.zw;
    vec3 spec = seen * (f0 * ab.x + ab.y) * ao;

    #ifdef LIT_AIR
      spec += min(glint * (f0 + (1.0 - f0) * pow(1.0 - nv, 5.0) * 0.5), vec3(4.0));
    #endif

    vec3 color = albedo * E / PI + spec;
    #ifdef SHEEN
      // Velvet and wool are brightest at a glance.
      color += base.rgb * E * pow(1.0 - nv, 3.0) * 0.16;
    #elif defined(LIT_AIR)
      color += base.rgb * E * pow(1.0 - nv, 3.0) * 0.16 * smoothstep(0.86, 0.95, rough);
    #endif
    #ifdef CRAFT
      color += vColor * vStuff.w;
    #endif
    #ifdef PERSON
      color += base.rgb * saturate(vMatter - 1.0) * 1.6;
    #endif
    #ifdef GLASS
      // Nothing to see of glass but what it mirrors.
      gl_FragColor = vec4(min(spec * uGain, vec3(6.0)), 0.0);
      return;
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
