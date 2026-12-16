import * as THREE from "three";

/**
 * Takes a painted Walker apart without touching its shape (0.53.0): a clean
 * cut, a hole burned through, or the whole thing crumbling to dust, with a
 * hot edge where it is eaten. Measured where each point was when the Walker
 * was built, so a wound stays put however it moves.
 */

export interface Wounds {
  /** A cut: a plane (normal, distance), and which side is kept. */
  cut: { value: THREE.Vector4 };
  /** 1 keeps what is above the cut, -1 below, 0 all of it. */
  keep: { value: number };
  /** A hole: where, and how wide. */
  hole: { value: THREE.Vector4 };
  /** How far it has crumbled, 0 to 1. */
  dust: { value: number };
  /** How hot the edges are. */
  heat: { value: number };
  ember: { value: THREE.Color };
}

export function makeWounds(ember: string): Wounds {
  return {
    cut: { value: new THREE.Vector4(0, 1, 0, 0) },
    keep: { value: 0 },
    hole: { value: new THREE.Vector4(0, 0, 0, 0) },
    dust: { value: 0 },
    heat: { value: 1 },
    ember: { value: new THREE.Color(ember) },
  };
}

const EATEN = `
uniform vec4 uCut, uHole; uniform float uKeep, uDust, uHeat; uniform vec3 uEmber;
float c1(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float c3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(c1(i),c1(i+vec3(1,0,0)),f.x),mix(c1(i+vec3(0,1,0)),c1(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(c1(i+vec3(0,0,1)),c1(i+vec3(1,0,1)),f.x),mix(c1(i+vec3(0,1,1)),c1(i+vec3(1,1,1)),f.x),f.y),f.z); }
/** How far this point is from being gone; below 0 it is. */
float left0(vec3 p){
  float d = 9.;
  if (abs(uKeep) > .5) d = min(d, (dot(p, uCut.xyz) - uCut.w) * uKeep);
  if (uHole.w > 0.) d = min(d, length((p - uHole.xyz).xy) + (c3(p * 3.) - .5) * .5 - uHole.w);
  if (uDust > 0.) d = min(d, ((c3(p * 1.1) * .5 + c3(p * 4.) * .3 + c3(p * 13.) * .1 + p.y * .05) - uDust * 1.6) * 3.);
  return d;
}`;

const uniformsOf = (w: Wounds) => ({
  uCut: w.cut,
  uKeep: w.keep,
  uHole: w.hole,
  uDust: w.dust,
  uHeat: w.heat,
  uEmber: w.ember,
});

type Compile = THREE.Material["onBeforeCompile"];

/** The same paint, that `wounds` can eat. Only for models/paint.js's. */
export function carved<M extends THREE.Material>(made: M, wounds: Wounds): M {
  const m = made.clone();
  m.userData = { ...made.userData };
  const before: Compile = made.onBeforeCompile;
  const key = made.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    before.call(made, s, r);
    Object.assign(s.uniforms, uniformsOf(wounds));
    // A rotor's blur isn't painted, so it doesn't know where it was built.
    if (!s.vertexShader.includes("vP0")) {
      s.vertexShader = s.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nattribute vec3 aP; varying vec3 vP0;"
        )
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvP0 = aP;"
        );
      s.fragmentShader = `varying vec3 vP0;\n${s.fragmentShader}`;
    }
    s.fragmentShader = s.fragmentShader.replace(
      "void main() {",
      `${EATEN}
      void main() {
        float left1 = left0(vP0);
        if (left1 < 0.) discard;`
    );
    const end = s.fragmentShader.lastIndexOf("}");
    s.fragmentShader = `${s.fragmentShader.slice(0, end)}
      float hot1 = (1. - smoothstep(0., .34, left1)) * uHeat;
      gl_FragColor = mix(gl_FragColor, vec4(uEmber * 1.7 + vec3(.7) * smoothstep(.5, 1., hot1), 1.), hot1);
    }`;
  };
  m.customProgramCacheKey = () => `${key}-carved`;
  return m;
}

/** Its shadow, eaten the same way. */
export function carvedShadow(wounds: Wounds): THREE.MeshDepthMaterial {
  const m = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    side: THREE.DoubleSide,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniformsOf(wounds));
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec3 aP; varying vec3 vP0;"
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvP0 = aP;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vP0; ${EATEN}`
      )
      .replace("void main() {", "void main() { if (left0(vP0) < 0.) discard;");
  };
  m.customProgramCacheKey = () => "hp-carved-shadow";
  return m;
}
