// What each picture is: built, lit, framed and drawn in the page.
import * as THREE from "three";
import {
  addLamp,
  bleedOf,
  dull,
  makePainter,
  paintModel,
  paintOver,
} from "/models/paint.js";
import { dice, throwPaint } from "/models/marks.js";
import {
  drawArena,
  drawStage,
  drawTitle,
  LIGHT,
  SIDE,
} from "/models/walkers.js";

/** Puts the camera where `g` fills `fill` of the frame, dead centre. */
function frame(st, g, dir, fill, shift = [0, 0]) {
  g.updateMatrixWorld(true);
  const pts = [];
  g.traverse((k) => {
    if (!k.isMesh || k.userData.isLoose) return;
    const a = k.geometry.attributes.position;
    const step = Math.max(1, Math.floor(a.count / 120));
    for (let i = 0; i < a.count; i += step)
      pts.push(
        new THREE.Vector3()
          .fromBufferAttribute(a, i)
          .applyMatrix4(k.matrixWorld)
      );
  });
  const box = new THREE.Box3().setFromPoints(pts);
  const at = box.getCenter(new THREE.Vector3());
  const d = new THREE.Vector3(...dir).normalize();
  let far = 30;
  const c = st.c;
  for (let n = 0; n < 14; n++) {
    c.position.copy(at).addScaledVector(d, far);
    c.lookAt(at);
    c.updateMatrixWorld(true);
    let x0 = 9,
      x1 = -9,
      y0 = 9,
      y1 = -9;
    for (const p of pts) {
      const q = p.clone().project(c);
      x0 = Math.min(x0, q.x);
      x1 = Math.max(x1, q.x);
      y0 = Math.min(y0, q.y);
      y1 = Math.max(y1, q.y);
    }
    const half = Math.tan((c.fov * Math.PI) / 360) * far;
    const right = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 1);
    at.addScaledVector(right, ((x0 + x1) / 2 - shift[0]) * half * c.aspect);
    at.addScaledVector(up, ((y0 + y1) / 2 - shift[1]) * half);
    far *= Math.max((x1 - x0) / 2 / fill, (y1 - y0) / 2 / fill);
  }
  c.position.copy(at).addScaledVector(d, far);
  c.lookAt(at);
  return { at, far };
}

const done = (st, look) => {
  paintOver(st, { style: window.TAKE, ...look });
  return st.r.domElement.toDataURL("image/png");
};

/** Draws what is in front of nothing, its glow and all: for sprites. */
function cutOut(st, { neon, unit, models, faction, up = 0.7 }) {
  models.forEach((g) =>
    paintModel(g, { faction, neon, style: window.TAKE, kind: "figure" })
  );
  const box = new THREE.Box3();
  models.forEach((g) => box.expandByObject(g));
  const mid = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3()).length();
  addLamp(st.s, mid, size, new THREE.Vector3(0, 0, 1), { up });
  const far = st.c.position.distanceTo(mid);
  st.c.near = far - size;
  st.c.far = far + size;
  st.c.updateProjectionMatrix();
  const painter = makePainter(st.r, { isAlpha: true });
  const px = st.r.getDrawingBufferSize(new THREE.Vector2());
  painter.setSize(px.x, px.y);
  painter.render(st.s, st.c, { neon, unit, depth: 0.4, glow: 0.6 });
  return st.r.domElement.toDataURL("image/png");
}

/** A number from a name, so each card has its own splats. */
const seedOf = (id) =>
  [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
const png = (st) => st.r.domElement.toDataURL("image/png");

window.SHOTS = {
  title: (o) => png(drawTitle(o)),
  arena: (o) => png(drawArena(o)),
  stage: (o) => png(drawStage(o)),

  /**
   * A mech on its card, painted in its side's colour with that colour's
   * light pouring in from behind. `isBoard`: the wide one for a slot.
   */
  unit({ id, faction, look, isBoard }) {
    const neon = look?.neon ?? LIGHT[faction];
    const [w, h] = isBoard ? [240, 180] : [240, 300];
    const st = makeStage({
      w,
      h,
      dpr: 2,
      fov: 22,
      cam: [0, 0, 1],
      look: [0, 0, 0],
    });
    const u = kit.buildUnit(id, { ...look, neon }, null);
    st.s.add(u);
    const dir = [-1, 0.3, 0.95];
    if (isBoard) frame(st, u, dir, 0.8, [0.04, -0.06]);
    else frame(st, u, dir, 0.88, [0, -0.04]);
    return done(st, {
      kind: "card",
      faction,
      neon,
      models: [u],
      seed: seedOf(id),
      body: look && [look.armour, look.second],
    });
  },
  order({ id, faction, size, dir = [-1, 0.34, 0.95], fill = 0.86 }) {
    const neon = LIGHT[faction];
    const st = makeStage({
      w: size,
      h: size,
      dpr: 2,
      fov: 22,
      cam: [0, 0, 1],
      look: [0, 0, 0],
    });
    const g = kit.buildOrder(id, st, { neon, rim: neon }, null);
    frame(st, g, dir, fill);
    return done(st, {
      kind: "card",
      faction,
      neon,
      models: [g],
      seed: seedOf(id),
    });
  },

  /** A commander's bust. The mood is in the tilt of the mask and its light. */
  face({ id, mood }) {
    const M = {
      smug: { rot: [-0.06, 0.3, 0.05], eye: 1, body: 1 },
      angry: {
        rot: [0.2, 0.12, 0],
        eye: 1.7,
        squint: 0.62,
        body: 1.25,
        y: -0.06,
      },
      rattled: {
        rot: [-0.02, 0.62, -0.14],
        eye: 0.5,
        squint: 1.25,
        body: 0.35,
      },
      gloat: { rot: [-0.3, 0.22, 0.07], eye: 1.35, body: 1.3 },
      defeated: {
        rot: [0.5, 0.16, 0.16],
        eye: 0.07,
        body: 0.03,
        y: -0.2,
      },
    }[mood];
    const st = makeStage({
      w: 240,
      h: 300,
      dpr: 2,
      fov: 24,
      // Head to hips (0.67.0), so their build is in the picture.
      cam: [0, -0.6, 16.5],
      look: [0, -1.9, 0],
    });
    const b = kit.buildBust(id, null);
    const { head, m } = b.userData;
    b.rotation.y = id === "vane" ? -0.5 : 0.3;
    const [x, y, z] = M.rot;
    // A cap brim hides the eyes when the head goes down.
    const nod = id === "varga" ? x * 0.2 - 0.04 : x;
    head.rotation.set(nod, (y - 0.3) * (id === "vane" ? -1 : 1), z);
    head.position.y += M.y ?? 0;
    m.hot.color.multiplyScalar(M.eye);
    m.neon.color.multiplyScalar(M.body);
    if (M.squint)
      head.traverse((n) => {
        if (n.isMesh && n.material === m.hot) n.scale.y *= M.squint;
      });
    b.scale.setScalar(
      ["vane", "kessra", "okoro", "rattle", "harrow"].includes(id) ? 0.9 : 1
    );
    st.s.add(b);
    return done(st, {
      kind: "face",
      faction: SIDE[id],
      neon: kit.WHO[id].neon,
      models: [b],
      seed: seedOf(id),
      power: Math.min(1.2, M.body),
    });
  },

  /** Where you find it: face down in a field, then with its eye lit. */
  field({ isLit, isWide, isHer = false }) {
    // Nobody has picked a side yet: no paint, only a pale light.
    const neon = LIGHT.neutral;
    const [w, h] = isWide ? [1024, 768] : [585, 1266];
    const st = makeStage({
      w,
      h,
      dpr: 2,
      fov: isWide ? 30 : 34,
      cam: isWide ? [-6, 2.6, 23] : [-5, 2.8, 30],
      look: isWide ? [0.2, 4.4, 0] : [0.6, 5.2, 0],
    });
    const a = kit.buildYours(neon, null, "wreck");
    // Down on its chest, head towards you, one shoulder ploughed under.
    const lie = new THREE.Group();
    if (!isLit) kit.powerDown(a);
    a.rotation.set(Math.PI / 2 - 0.1, 0, 0);
    a.position.set(0, 1.5, -11);
    lie.add(a);
    lie.rotation.set(0, -0.5, 0.2);
    lie.position.set(1.4, 0, 1);
    a.userData.head.rotation.set(-1.15, 0.1, 0.22);
    st.s.add(lie);

    const p = kit.buildFigure(isHer ? "her" : "you", null, { neon, rim: neon });
    p.scale.setScalar(0.4);
    p.position.set(isWide ? -5.6 : -3.4, 0, 8);
    p.rotation.y = 2.2;
    st.s.add(p);

    // Grass: thin blades, thickest round the wreck.
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const N = 60000;
    const blade = new THREE.ConeGeometry(0.022, 1, 3);
    blade.translate(0, 0.5, 0);
    const grass = new THREE.InstancedMesh(blade, dull(0x1b1440), N);
    const o = new THREE.Object3D();
    for (let i = 0; i < N; i++) {
      const z = 22 - Math.pow(rnd(), 0.8) * 70;
      o.position.set((rnd() - 0.5) * 80, -0.1, z);
      o.rotation.set((rnd() - 0.5) * 0.7, rnd() * 6, (rnd() - 0.3) * 0.7);
      o.scale.set(1, 0.5 + rnd() * rnd() * 1.9, 1);
      o.updateMatrix();
      grass.setMatrixAt(i, o.matrix);
    }
    grass.receiveShadow = true;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(300, 300),
      dull(0x06040f)
    );
    ground.rotation.x = -Math.PI / 2;
    st.s.add(grass, ground);

    // The old war, still standing where it stopped.
    (isWide
      ? [
          [5, -62, 0.5, 0.1],
          [58, -92, -0.7, -0.14],
        ]
      : [[6.4, -64, 0.5, 0.1]]
    ).forEach(([x, z, turn, lean]) => {
      const b = kit.buildYours(neon, null, "wreck");
      const black = new THREE.MeshBasicMaterial({ color: 0x020108 });
      b.traverse((k) => {
        if (k.isMesh) k.material = black;
      });
      b.position.set(x, -1.5, z);
      b.rotation.set(0.06, turn, lean);
      st.s.add(b);
    });
    // Night, and a violet glow low in the sky behind it all.
    const sky = new THREE.Mesh(
      new THREE.PlaneGeometry(700, 360),
      new THREE.ShaderMaterial({
        depthWrite: false,
        vertexShader:
          "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
        fragmentShader: `varying vec2 u;
          float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5); }
          void main(){
            float y = (u.y - .5) * 360.;
            float low = exp(-max(y, 0.) / 34.);
            vec3 c = vec3(.035, .008, .12) * low + vec3(.2, .02, .2) * exp(-max(y, 0.) / 8.) * .7 + vec3(.004, .002, .014);
            vec2 g = u * vec2(700., 360.) / 1.3; vec2 q = floor(g);
            float s = step(.993, h(q)) * smoothstep(.3, .05, length(fract(g) - .5)) * .5;
            c += s * vec3(.8, .75, 1.) * (1. - low) * h(q + 4.);
            gl_FragColor = vec4(c, 0.);
          }`,
      })
    );
    sky.position.set(0, 0, -135);
    st.s.add(sky);
    const look = { faction: "neutral", neon, style: "lights" };
    paintModel(a, { ...look, kind: "walker", power: isLit ? 0.9 : 0.03 });
    paintModel(p, { ...look, kind: "figure", power: isLit ? 1 : 0.6 });
    st.s.traverse((k) => {
      if (k.isMesh) k.castShadow = k.receiveShadow = k !== sky;
    });
    const mid = new THREE.Vector3(0, 3, 0);
    const lamp = addLamp(st.s, mid, 26, new THREE.Vector3(0, 0, 1), {
      up: 1.1,
      side: -0.6,
      front: -0.35,
    });
    lamp.color.set("#b9b4ff");
    lamp.intensity *= 0.62;
    if (isLit) {
      const eye = new THREE.PointLight(0xaab0ff, 90, 24, 1.6);
      eye.position.set(1, 2.6, 5.5);
      st.s.add(eye);
    }
    st.c.near = 2;
    st.c.far = 260;
    st.c.updateProjectionMatrix();
    const painter = makePainter(st.r);
    const px = st.r.getDrawingBufferSize(new THREE.Vector2());
    painter.setSize(px.x, px.y);
    painter.render(st.s, st.c, { neon, unit: px.y / 1500, depth: 1 });
    return png(st);
  },

  /** Someone on their own, to look them over. Never shipped. */
  person({
    who,
    side = "overwatch",
    yaw = 0,
    mode,
    p = null,
    crop,
    w = 450,
    h = 900,
  }) {
    const isYou = who === "you" || who === "her";
    const neon = isYou ? LIGHT[side] : kit.WHO[who].neon;
    const [y, tall] = crop ?? [3.4, 7.4];
    const st = makeStage({
      w,
      h,
      dpr: 2,
      fov: 20,
      cam: [0, y, tall / 2 / Math.tan(Math.PI / 18)],
      look: [0, y, 0],
    });
    const g = kit.buildFigure(who, null, { neon, rim: neon }, 1);
    g.userData.kind = "figure";
    g.userData.pose(p, mode);
    g.rotation.y = yaw;
    st.s.add(g);
    return done(st, {
      kind: "title",
      faction: isYou ? side : SIDE[who],
      neon,
      models: [g],
    });
  },

  /** Someone's face, for looking over while it is being sculpted. */
  look({
    who,
    mood,
    yaw = 0,
    pitch = 0,
    crop = [5.95, 1.9],
    neon = "#ff5a6e",
    faction = "rattlers",
    detail = 1,
    w = 400,
    h = 500,
  }) {
    const [y, tall] = crop;
    const st = makeStage({
      w,
      h,
      dpr: 2,
      fov: 16,
      cam: [0, y, tall / 2 / Math.tan((8 * Math.PI) / 180)],
      look: [0, y, 0],
    });
    const g = kit.buildPerson(who, {
      neon,
      mood,
      detail,
      soft: who === "juno" ? 1 : 0,
    });
    g.userData.joints.head.rotation.set(pitch, 0, 0);
    g.rotation.y = yaw;
    st.s.add(g);
    return done(st, {
      kind: "face",
      faction,
      neon,
      models: [g],
      focus: { at: [0, y, 0], size: Math.max(2.4, tall * 1.5) },
      lamp: { up: 0.5, side: -0.55, front: 1, mapSize: 4096 },
    });
  },

  /**
   * Juno or Cass (0.63.0), head and shoulders in their own light: how they
   * look while they talk to you.
   */
  costar({ who, mood }) {
    // Helmets on (0.63.0): their hair, their build, their colours, and how
    // they hold themselves say who they are and how they feel.
    const C = {
      juno: {
        neon: "#ff5a6e",
        body: ["#6a2034", "#34101c"],
        figure: "her",
        yaw: -0.3,
      },
      cass: {
        neon: "#5ab4ff",
        body: ["#1e3656", "#0e1a2e"],
        figure: "you",
        yaw: 0.3,
      },
    }[who];
    const side = who === "juno" ? 1 : -1;
    /** Head [down, turn, tilt] and how far the body turns. */
    const POSE = {
      soft: { head: [0.08, 0, 0.12], turn: 0 },
      grin: { head: [-0.12, 0.1, -0.08], turn: 0.05 },
      smirk: { head: [0.02, -0.25, 0.2], turn: -0.2 },
      wink: { head: [0.05, 0.2, 0.28], turn: 0.15 },
      worried: { head: [0.28, 0.1, -0.05], turn: 0.1 },
      shy: { head: [0.32, -0.35, 0.18], turn: -0.35 },
    }[mood];
    const st = makeStage({
      w: 480,
      h: 600,
      dpr: 2,
      fov: 18,
      cam: [0, 5.0, 4.6 / 2 / Math.tan((9 * Math.PI) / 180)],
      look: [0, 5.0, 0],
    });
    const g = kit.buildFigure(C.figure, null, { neon: C.neon, rim: C.neon }, 1);
    g.userData.kind = "figure";
    g.userData.pose(null);
    const { head, neck } = g.userData.joints;
    const [down, turn, tilt] = POSE.head;
    neck.rotation.x += down * 0.4;
    head.rotation.set(down * 0.6, turn * side, tilt * side);
    // Leaning in, or back.
    g.userData.joints.chest.rotation.x += down * 0.25;
    g.rotation.y = C.yaw + POSE.turn * side;
    st.s.add(g);
    return done(st, {
      kind: "title",
      faction: "neutral",
      neon: C.neon,
      body: C.body,
      models: [g],
    });
  },

  /** Your Walker's face with paint thrown over it: the home-screen icon. */
  icon({
    side = "brass",
    seed = 3,
    yaw = 0.3,
    x = 0.66,
    y = 11.45,
    tall = 4.3,
    big = 1.5,
    burst = 6,
    at = [0.45, 11.5],
    size = 7.6,
  } = {}) {
    const neon = LIGHT[side];
    const fov = 14;
    const far = tall / 2 / Math.tan((fov * Math.PI) / 360);
    const st = makeStage({
      w: 512,
      h: 512,
      dpr: 2,
      fov,
      cam: [x, y - 0.9, far],
      look: [x, y, 0],
    });
    const a = kit.buildYours(neon, null);
    // The head gets a throw of its own; its lights keep their strength.
    const { head } = a.userData;
    paintModel(head, { faction: side, neon, kind: "bust", seed });
    head.traverse((k) => {
      if (k.material?.isMeshBasicMaterial) k.material.name = "";
    });
    head.scale.multiplyScalar(big);
    head.position.z += 1.6;
    head.position.y += 0.25;
    a.rotation.y = yaw;
    st.s.add(a);
    // A burst of paint on the air behind it, so the helmet's shape reads
    // when the whole icon is as small as a word.
    const c = document.createElement("canvas");
    c.width = c.height = 1024;
    throwPaint(c.getContext("2d"), dice(burst), [512, 512], 250, {
      dir: -Math.PI / 2,
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const splat = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.ShaderMaterial({
        uniforms: { t: { value: t }, c: { value: new THREE.Color(neon) } },
        vertexShader:
          "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
        fragmentShader:
          "varying vec2 v; uniform sampler2D t; uniform vec3 c; void main(){ float a = texture2D(t, v).a; if (a < .4) discard; gl_FragColor = vec4(c * .8, .75); }",
      })
    );
    splat.position.set(at[0], at[1], -3.2);
    st.s.add(splat);
    return done(st, {
      kind: "icon",
      faction: side,
      neon,
      models: [a],
    });
  },

  /** A pilot's ten frames in a row: eight running right, stand, leap. */
  pilot({ who }) {
    const isHer = who.startsWith("her-");
    const yours = who.startsWith("you-") || isHer ? who.slice(4) : null;
    const neon = yours ? LIGHT[yours] : kit.WHO[who].neon;
    const st = makeStage({
      w: 1000,
      h: 130,
      dpr: 2,
      fov: 1.6,
      cam: [0, 3.6, 344.6],
      look: [0, 3.6, 0],
    });
    const wide = 2 * Math.tan((0.8 * Math.PI) / 180) * 344.6 * (1000 / 130);
    const row = [];
    for (let i = 0; i < 10; i++) {
      const p = kit.buildFigure(isHer ? "her" : yours ? "you" : who, null, {
        neon,
        rim: neon,
      });
      const x = ((i + 0.5) / 10 - 0.5) * wide;
      p.position.set(x, 0.15, 0);
      if (i < 8) {
        p.userData.pose((i / 8) * Math.PI * 2);
        p.rotation.y = Math.PI / 2 - 0.25;
        p.position.y += Math.abs(Math.sin((i / 8) * Math.PI * 2)) * 0.2;
      } else if (i === 8) {
        p.userData.pose(0, "stand");
        p.rotation.y = 2.3;
      } else {
        p.userData.pose(0, "leap");
        p.rotation.set(0, 2.0, -0.2);
        p.position.y += 0.5;
      }
      st.s.add(p);
      row.push(p);
    }
    return cutOut(st, {
      neon,
      unit: 0.42,
      models: row,
      faction: yours ?? SIDE[who],
    });
  },

  /**
   * A pilot leaving (0.37.0), two frames in a row: strapped into the rocket
   * seat, then hanging under a chute in their light.
   */
  eject({ who }) {
    const isHer = who.startsWith("her-");
    const yours = who.startsWith("you-") || isHer ? who.slice(4) : null;
    const neon = yours ? LIGHT[yours] : kit.WHO[who].neon;
    const st = makeStage({
      w: 800,
      h: 560,
      dpr: 1,
      fov: 3,
      cam: [0, 10, 420],
      look: [0, 10, 0],
    });
    const glow = new THREE.MeshBasicMaterial({
      name: "neon",
      color: new THREE.Color(neon).multiplyScalar(2.2),
      toneMapped: false,
    });
    const steel = new THREE.MeshPhysicalMaterial({
      name: "plate2",
      color: 0x2a2f38,
      metalness: 0.7,
      roughness: 0.36,
      clearcoat: 0.8,
    });
    const add = (parent, geo, mat, x, y, z, rx = 0, rz = 0) => {
      const k = new THREE.Mesh(geo, mat);
      k.position.set(x, y, z);
      k.rotation.set(rx, 0, rz);
      parent.add(k);
      return k;
    };
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

    // The seat: twice the hanging pilot's size, it is the close one.
    const seat = new THREE.Group();
    const rider = kit.buildFigure(isHer ? "her" : yours ? "you" : who, null, {
      neon,
      rim: neon,
    });
    rider.userData.pose(0, "seat");
    seat.add(rider);
    add(seat, box(1.9, 4.1, 0.35), steel, 0, 5.1, -0.85, -0.06);
    add(seat, box(1.1, 0.9, 0.4), steel, 0, 7.1, -0.95);
    add(seat, box(1.9, 0.4, 2.1), steel, 0, 3.05, 0.25);
    for (const s of [-1, 1]) {
      add(seat, box(0.07, 4.2, 0.1), glow, s * 0.99, 5.1, -0.7, -0.06);
      add(seat, box(0.2, 0.7, 1.7), steel, s * 1.02, 3.35, 0.2);
      add(seat, box(0.06, 0.07, 1.7), glow, s * 1.13, 3.7, 0.2);
      add(
        seat,
        new THREE.CylinderGeometry(0.3, 0.46, 1, 28),
        steel,
        s * 0.55,
        2.4,
        -0.3
      );
      add(
        seat,
        new THREE.TorusGeometry(0.42, 0.06, 10, 32),
        glow,
        s * 0.55,
        1.92,
        -0.3,
        Math.PI / 2
      );
    }
    seat.scale.setScalar(2.3);
    seat.position.set(-8, -1, 0);
    seat.rotation.set(0.05, 0.6, 0);
    st.s.add(seat);

    // The chute: ten gores, light and dark in turn, scalloped at the hem.
    const drop = new THREE.Group();
    const hanger = kit.buildFigure(isHer ? "her" : yours ? "you" : who, null, {
      neon,
      rim: neon,
    });
    hanger.userData.pose(0, "hang");
    hanger.position.y = -1;
    hanger.rotation.y = 0.4;
    drop.add(hanger);
    const GORES = 10;
    const bright = new THREE.Color(neon);
    for (let i = 0; i < GORES; i++) {
      const wide = (Math.PI * 2) / GORES;
      const geo = new THREE.SphereGeometry(
        7,
        14,
        18,
        i * wide,
        wide,
        0,
        Math.PI * 0.42
      );
      const at = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let k = 0; k < at.count; k++) {
        const belly = Math.sin(uv.getX(k) * Math.PI);
        const down = 1 - uv.getY(k);
        at.setXYZ(
          k,
          at.getX(k) * (1 + belly * 0.07 * down),
          at.getY(k) * 0.8 + belly * 0.75 * down * down,
          at.getZ(k) * (1 + belly * 0.07 * down)
        );
      }
      geo.computeVertexNormals();
      const isLit = i % 2 === 0;
      add(
        drop,
        geo,
        isLit
          ? new THREE.MeshLambertMaterial({
              color: bright,
              emissive: bright,
              emissiveIntensity: 0.35,
              side: THREE.DoubleSide,
            })
          : dull(
              new THREE.Color(bleedOf(neon)).multiplyScalar(0.22),
              THREE.DoubleSide
            ),
        0,
        12.4,
        0
      );
      // A line from each seam to the shoulders.
      const a = i * wide;
      const r = 7 * Math.sin(Math.PI * 0.42);
      const from = new THREE.Vector3(
        -Math.cos(a) * r,
        12.4 + 7 * Math.cos(Math.PI * 0.42) * 0.8,
        Math.sin(a) * r
      );
      const to = new THREE.Vector3(Math.cos(a) < 0 ? 0.8 : -0.8, 5.6, 0);
      const line = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, from.distanceTo(to), 5),
        new THREE.MeshBasicMaterial({ color: 0xdfe6f2 })
      );
      line.position.copy(from).add(to).multiplyScalar(0.5);
      line.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        from.clone().sub(to).normalize()
      );
      drop.add(line);
    }
    drop.position.set(8, 0.6, 0);
    drop.rotation.x = 0.12;
    st.s.add(drop);
    return cutOut(st, {
      neon,
      unit: 0.8,
      models: [seat, drop],
      faction: yours ?? SIDE[who],
    });
  },
};
window.shotsReady = true;
