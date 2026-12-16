// Joints for a built Walker, and the poses it strikes. Nothing here knows
// about battles: battle/live decides what to play and when.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const THIGH = 2.2;
const SHIN = 3.35;

/** Cuts a limb in two at `at` (in its own space): what is below moves. */
function cut(limb, name, at) {
  const joint = new THREE.Group();
  joint.name = name;
  joint.position.copy(at);
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  const below = [...limb.children].filter((k) => {
    if (!k.isMesh) return false;
    k.geometry.computeBoundingBox();
    box.copy(k.geometry.boundingBox);
    k.updateMatrix();
    box.applyMatrix4(k.matrix);
    return box.getCenter(v).y < at.y - 0.02;
  });
  limb.add(joint);
  below.forEach((k) => {
    joint.add(k);
    k.position.sub(at);
  });
  return joint;
}

/** Sorts a Walker's parts onto joints. Call it before it is painted. */
export function rigWalker(walker) {
  const { limbs, head } = walker.userData;
  const joint = (name, y) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.y = y;
    return g;
  };
  // Everything hangs off the hips, so they can drop; the feet stay put.
  const hips = joint("hips", 6.4);
  const waist = joint("waist", 0.7);
  const legs = limbs.filter((l) => l.kind === "leg");
  const isLeg = (k) => legs.some((l) => l.g === k);
  const box = new THREE.Box3();
  const parts = [...walker.children];
  walker.add(hips);
  hips.add(waist);
  for (const k of parts) {
    if (isLeg(k)) {
      hips.add(k);
      k.position.y -= 6.4;
      continue;
    }
    // The pelvis stays with the legs; the rest turns at the waist.
    let isLow = false;
    if (k.isMesh) {
      k.updateMatrix();
      k.geometry.computeBoundingBox();
      box.copy(k.geometry.boundingBox).applyMatrix4(k.matrix);
      isLow = box.max.y < 7.2;
    }
    (isLow ? hips : waist).add(k);
    k.position.y -= isLow ? 6.4 : 7.1;
  }
  const rig = {
    root: walker,
    hips,
    waist,
    head,
    arms: {},
    legs: {},
    moving: {},
  };
  for (const { kind, s, g } of limbs) {
    if (kind === "arm")
      rig.arms[s] = {
        arm: g,
        fore: cut(g, "fore", new THREE.Vector3(0, -1.85, 0)),
        z: g.rotation.z,
      };
    else if (kind === "leg") {
      const shin = cut(g, "shin", new THREE.Vector3(0, -THIGH, 0));
      const foot = cut(shin, "foot", new THREE.Vector3(0, -SHIN, 0));
      rig.legs[s] = { leg: g, shin, foot, z: g.rotation.z };
    }
  }
  // A trophy's own moving parts.
  walker.traverse((k) => {
    if (k.isGroup && k.name && !rig.moving[k.name]) {
      const key = rig.moving[k.name] ? `${k.name}-2` : k.name;
      rig.moving[key] = k;
    }
  });
  const wings = [];
  const rotors = [];
  const drones = [];
  const blades = [];
  walker.traverse((k) => {
    if (/^wing/.test(k.name)) wings.push(k);
    if (k.name === "rotor") rotors.push(k);
    if (/^drone/.test(k.name)) drones.push(k);
    if (/^blade/.test(k.name)) blades.push(k);
  });
  Object.assign(rig, { wings, rotors, drones, blades });
  const rest = (k) => {
    k.userData.at = k.position.clone();
    k.userData.turn = k.rotation.clone();
  };
  [head, ...wings, ...drones, ...blades, ...Object.values(rig.moving)].forEach(
    rest
  );
  rig.hipY = hips.position.y;
  walker.userData.rig = rig;
  return rig;
}

/** Standing easy. Arms are [forward, out, elbow], in radians. */
export const EASY = {
  turn: 0,
  crouch: 0,
  lean: 0,
  roll: 0,
  twist: 0,
  nod: 0,
  look: 0,
  right: [0, 0, 0],
  left: [0, 0, 0],
  stepRight: 0,
  stepLeft: 0,
  flare: 0,
  hop: 0,
};

/** Puts a rigged Walker in a pose; `t` is seconds, for what never rests. */
export function strike(rig, p, t = 0) {
  const { hips, waist, head } = rig;
  rig.root.rotation.y = (rig.root.userData.yaw ?? 0) + p.turn;
  // Knees bend for a crouch, by the law of cosines; feet stay flat.
  const down = Math.min(1.5, Math.max(0, p.crouch));
  hips.position.y = rig.hipY - down + p.hop;
  const bend = (leg, lift) => {
    if (!leg) return;
    const d = THIGH + SHIN - Math.min(2.4, down + lift);
    const acos = (v) => Math.acos(Math.min(1, Math.max(-1, v)));
    const hip = acos((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d));
    const knee =
      Math.PI -
      acos((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN));
    const on = lift * 0.16;
    leg.leg.rotation.set(-hip - on, 0, leg.z * (1 + down * 0.5));
    leg.shin.rotation.x = knee;
    leg.foot.rotation.set(hip - knee + on, 0, -leg.z * down * 0.5);
  };
  bend(rig.legs[1], p.stepLeft);
  bend(rig.legs[-1], p.stepRight);
  waist.rotation.set(p.lean, p.twist, p.roll);
  const h = head.userData.turn;
  head.rotation.set(h.x + p.nod, h.y + p.look, h.z);
  for (const [s, [on, out, elbow]] of [
    [1, p.left],
    [-1, p.right],
  ]) {
    const a = rig.arms[s];
    if (!a) continue;
    a.arm.rotation.set(-on, 0, a.z + s * out);
    a.fore.rotation.x = -elbow;
  }
  // Trophies: wings beat, drones hover, a fan opens, a dish looks round.
  const breathe = Math.sin(t * 1.7);
  for (const w of rig.wings) {
    const s = Math.sign(w.position.x) || 1;
    const r = w.userData.turn;
    w.rotation.set(
      r.x,
      r.y - s * (breathe * 0.09 + p.flare * 0.5 * Math.sin(t * 9)),
      r.z + s * p.flare * 0.12
    );
  }
  rig.drones.forEach((d, i) => {
    const at = d.userData.at;
    d.position.set(
      at.x + Math.sin(t * 0.9 + i * 2.1) * 0.22,
      at.y + Math.sin(t * 1.6 + i * 1.3) * 0.2 + p.flare * 0.9,
      at.z + Math.cos(t * 0.8 + i) * 0.2 + p.flare * 1.5
    );
  });
  rig.rotors.forEach((r, i) => (r.rotation.y = t * (i % 2 ? 23 : -23)));
  rig.blades.forEach((b) => {
    const r = b.userData.turn;
    b.rotation.set(r.x, r.y, r.z * (1 + p.flare * 0.14));
  });
  const { dish, yagi, boom, hang, gun } = rig.moving;
  const ease = (k, f) => k && f(k, k.userData.turn);
  ease(dish, (k, r) => (k.rotation.y = r.y + Math.sin(t * 0.5) * 0.5));
  ease(yagi, (k, r) => (k.rotation.z = r.z + Math.sin(t * 0.7) * 0.05));
  ease(boom, (k, r) => (k.rotation.y = r.y + Math.sin(t * 0.45) * 0.22));
  ease(hang, (k, r) =>
    k.rotation.set(
      r.x + Math.sin(t * 1.9) * 0.08 - p.lean,
      0,
      r.z + Math.sin(t * 1.5) * 0.07 - p.roll
    )
  );
  ease(gun, (k, r) => (k.rotation.x = r.x - p.flare * 0.1));
}

/**
 * One mesh for each joint and material, so a few hundred parts draw in a
 * few dozen calls. Parts in a hidden group are left out. Paint first.
 */
export function bakeJoints(root) {
  root.updateMatrixWorld(true);
  const made = [];
  const jobs = new Map();
  const dead = [];
  const visit = (k, joint) => {
    if (!k.visible) return;
    if (k.isGroup) joint = k;
    // A sculpted body is one piece already, and bends.
    if (k.isMesh && !k.isSkinnedMesh) {
      dead.push(k);
      // The models place a few parts at a rotation that isn't a number.
      if (k.matrixWorld.elements.every(Number.isFinite)) {
        if (!jobs.has(joint)) jobs.set(joint, new Map());
        const by = jobs.get(joint);
        if (!by.has(k.material)) by.set(k.material, []);
        by.get(k.material).push(k);
      }
    }
    k.children.forEach((c) => visit(c, joint));
  };
  visit(root, root);
  jobs.forEach((by, joint) => {
    const inv = joint.matrixWorld.clone().invert();
    by.forEach((meshes, material) => {
      const parts = meshes.map((k) => {
        const g = k.geometry.index
          ? k.geometry.toNonIndexed()
          : k.geometry.clone();
        for (const a of Object.keys(g.attributes))
          if (!["position", "normal", "aP", "aN", "aE"].includes(a))
            g.deleteAttribute(a);
        g.clearGroups();
        g.applyMatrix4(
          new THREE.Matrix4().multiplyMatrices(inv, k.matrixWorld)
        );
        return g;
      });
      const g = mergeGeometries(parts);
      parts.forEach((p) => p.dispose());
      if (!g) return;
      const mesh = new THREE.Mesh(g, material);
      mesh.castShadow = mesh.receiveShadow = true;
      made.push([joint, mesh]);
    });
  });
  dead.forEach((k) => {
    k.geometry.dispose();
    k.removeFromParent();
  });
  made.forEach(([joint, mesh]) => joint.add(mesh));
  return {
    dispose() {
      made.forEach(([, mesh]) => {
        mesh.geometry.dispose();
        mesh.material.dispose();
      });
    },
  };
}
