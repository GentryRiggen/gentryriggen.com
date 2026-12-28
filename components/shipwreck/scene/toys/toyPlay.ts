import { Quaternion, Vector3 } from "three";
import { TAP_S, type TapKind, type Turn } from "@/lib/shipwreck/toys/taps";
import type { Puffs } from "./puffs";

/**
 * How a tapped toy moves (1.90): `playToy` bends the place, turn and size
 * the sea gives it, from `u` seconds since the tap, back to nothing at the
 * end. Reduced motion: it swells a little and settles, no more.
 */
const spin = new Quaternion();
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);

/** A hop's height (0 to 1) over its share `k` of the time. */
const hop = (k: number) => (k <= 0 || k >= 1 ? 0 : 4 * k * (1 - k));
const ease = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};

export function playToy(
  kind: TapKind,
  turn: Turn,
  u: number,
  isCalm: boolean,
  pos: Vector3,
  quat: Quaternion,
  size: Vector3
): void {
  const k = u / TAP_S[kind];
  if (k <= 0 || k >= 1) return;
  const s = size.x;
  const fade = 1 - k;
  if (isCalm) {
    size.multiplyScalar(1 + 0.14 * Math.sin(Math.PI * k));
    return;
  }
  const turnBy = (axis: Vector3, a: number) =>
    quat.multiply(spin.setFromAxisAngle(axis, a));
  const squash = (y: number) => {
    size.y *= 1 + y;
    size.x *= 1 - y * 0.5;
    size.z *= 1 - y * 0.5;
  };
  switch (kind) {
    case "brick":
    case "square":
      if (turn === 0) {
        pos.y += 9 * s * hop(k / 0.75);
        turnBy(Z, Math.PI * 2 * ease(k / 0.75));
      } else if (turn === 1) {
        // Clack, clack, clack: three little ones.
        pos.y += 3.6 * s * hop((k * 3.4) % 1) * (k < 0.88 ? 1 : 0);
        turnBy(X, 0.3 * Math.sin(u * 22) * fade);
      } else {
        pos.y += 5 * s * hop(k / 0.6);
        turnBy(Y, Math.PI * 4 * ease(k));
      }
      return;
    case "octopus":
      squash(0.3 * Math.sin(u * 17) * fade);
      if (turn === 0) turnBy(Z, 0.4 * Math.sin(u * 12) * fade);
      if (turn === 1) turnBy(Y, Math.PI * 4 * ease(k));
      if (turn === 2)
        // Under, and up again with a pop.
        pos.y += s * (k < 0.4 ? -5 * hop(k / 0.4) : 7 * hop((k - 0.4) / 0.5));
      return;
    case "dragon":
      // It rears up to puff (nose up is about its z).
      turnBy(Z, (turn === 1 ? 0.35 : 0.6) * Math.sin(Math.PI * k));
      if (turn === 1) pos.y += 1.8 * s * hop((k * 3) % 1);
      if (turn === 2) turnBy(Y, Math.PI * 2 * ease(k));
      return;
    case "flower":
      pos.y += (turn === 1 ? 7 : 2.5) * s * hop(k);
      turnBy(Y, Math.PI * 2 * (turn + 1) * ease(k));
      if (turn === 2) squash(0.25 * Math.sin(u * 14) * fade);
      return;
    case "flipper":
      turnBy(Z, 0.75 * Math.abs(Math.sin(u * 8)) * fade);
      if (turn === 2) turnBy(X, Math.PI * 2 * ease(k));
      if (turn > 0) pos.y += 5 * s * hop(k);
      return;
    case "raft": {
      const b = Math.abs(Math.sin(k * Math.PI * 4)) * fade;
      pos.y += 6.5 * s * b;
      squash(0.45 * Math.cos(k * Math.PI * 8) * fade);
      if (turn === 1) turnBy(X, Math.PI * 2 * ease(k * 1.6));
      if (turn === 2) turnBy(Y, Math.PI * 4 * ease(k));
      return;
    }
    case "duck":
      if (turn === 0) turnBy(Y, Math.PI * 4 * ease(k));
      if (turn === 1) {
        // Tail up, as a real one feeds.
        turnBy(Z, -1.7 * Math.sin(Math.PI * k));
        pos.y -= s * Math.sin(Math.PI * k);
      }
      if (turn === 2) {
        pos.y += 6 * s * hop(k * 1.4);
        turnBy(Y, Math.PI * 2 * ease(k * 1.4));
      }
      squash(-0.28 * Math.sin(Math.min(1, u * 5) * Math.PI));
      return;
    case "giant":
      squash(-0.13 * Math.sin(Math.min(1, u * 2) * Math.PI));
      if (turn === 0) turnBy(Z, 0.22 * Math.sin(k * Math.PI * 4) * fade);
      if (turn === 1) turnBy(Y, Math.PI * 2 * ease(k));
      if (turn === 2) pos.y += 14 * hop(k / 0.55);
      return;
  }
}

const at = new Vector3();
const nose = new Vector3();

/** What it lets out as it is tapped: smoke, a squirt, a splash. */
export function puffsFor(
  puffs: Puffs,
  kind: TapKind,
  turn: Turn,
  now: number,
  pos: Vector3,
  quat: Quaternion,
  s: number,
  isCalm: boolean
): void {
  const r = Math.random;
  if (kind === "dragon") {
    nose.set(5.8, 4.4, 0).multiplyScalar(s).applyQuaternion(quat);
    at.copy(pos).add(nose);
    nose.set(1, 0.35, 0).applyQuaternion(quat);
    const go = isCalm ? 1.2 : 6;
    for (let i = 0; i < 15; i += 1)
      puffs.add({
        born: now + (turn === 1 ? (i % 3) * 0.3 : i * 0.035) + 0.3,
        life: 1.7 + 0.8 * r(),
        from: at,
        speed: [
          nose.x * go * (0.6 + r()) + (r() - 0.5) * 2,
          nose.y * go + 1.5 + r() * 2,
          nose.z * go * (0.6 + r()) + (r() - 0.5) * 2,
        ],
        weight: -0.12,
        size: 2.6 * s,
        grow: 2.2,
        colour: 0xe9eef2,
        alpha: 0.62,
      });
    return;
  }
  if (isCalm) return;
  if (kind === "octopus") {
    const way = r() * Math.PI * 2;
    for (let i = 0; i < 26; i += 1) {
      const a = turn === 1 ? (i / 26) * Math.PI * 4 : way;
      const out = turn === 0 ? 3 : 9;
      puffs.add({
        born: now + 0.45 + i * (turn === 1 ? 0.04 : 0.018),
        life: 1.7,
        from: at.copy(pos).setY(pos.y + 5 * s),
        speed: [Math.cos(a) * out + r(), 15 + 3 * r(), Math.sin(a) * out + r()],
        weight: 1,
        size: 1.9 * s,
        grow: 0.4,
        colour: 0xbfeaff,
        alpha: 0.85,
      });
    }
    return;
  }
  // Everything else: the sea jumps where it was.
  const isBig = kind === "giant";
  for (let i = 0; i < (isBig ? 90 : 9); i += 1) {
    const a = r() * Math.PI * 2;
    const ringM = isBig ? 13 : 2.4 * s;
    at.set(pos.x + Math.cos(a) * ringM, pos.y, pos.z + Math.sin(a) * ringM);
    const v = isBig ? 12 : 4;
    puffs.add({
      born: now + (isBig && turn === 2 ? TAP_S.giant * 0.52 : 0.02),
      life: isBig ? 2 : 1,
      from: at,
      speed: [Math.cos(a) * v * r(), v * (0.9 + r()), Math.sin(a) * v * r()],
      weight: 1,
      size: isBig ? 2.7 : 1.8,
      grow: 0.8,
      colour: 0xe6f3fa,
      alpha: isBig ? 0.8 : 0.6,
    });
  }
}
