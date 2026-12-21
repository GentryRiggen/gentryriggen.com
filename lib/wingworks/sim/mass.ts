import { add, dot, qRotate, scale, sub, v3, type Vec3 } from "../math";
import type { ResolvedPart } from "../build/layout";

export type Mat3 = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];
export interface MassProps {
  mass: number;
  com: Vec3;
  /** Row-major, about the COM, plane-local axes. */
  inertia: Mat3;
  invInertia: Mat3;
}

export const FUEL_KG_PER_LITRE = 0.8;
/** One unit of cargo, kg. */
export const CARGO_UNIT_KG = 40;

/** Cargo units the plane can hold: every hold's `cargoUnits`, cockpits too. */
export function cargoCapacity(parts: ResolvedPart[]): number {
  let units = 0;
  for (const p of parts) units += p.def.cargoUnits ?? 0;
  return units;
}

const IDENTITY: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

function inverse(m: Mat3): Mat3 {
  const [a, b, c, d, e, f, g, h, i] = m;
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const det = a * A + b * B + c * C;
  if (Math.abs(det) < 1e-12) return IDENTITY;
  const k = 1 / det;
  return [
    A * k,
    -(b * i - c * h) * k,
    (b * f - c * e) * k,
    B * k,
    (a * i - c * g) * k,
    -(a * f - c * d) * k,
    C * k,
    -(a * h - b * g) * k,
    (a * e - b * d) * k,
  ];
}

/**
 * Mass, centre of mass and inertia of the whole plane. Fuel (0.8 kg/L) is
 * spread over the tanks by capacity (never more than they hold), cargo over
 * every hold by its units (a cockpit holds one). Each part is a solid box.
 */
export function massProps(
  parts: ResolvedPart[],
  fuelLitres: number,
  cargoKg: number
): MassProps {
  let capacity = 0;
  let units = 0;
  for (const p of parts) {
    capacity += p.def.fuel ?? 0;
    units += p.def.cargoUnits ?? 0;
  }
  const fuel = capacity > 0 ? Math.min(Math.max(fuelLitres, 0), capacity) : 0;
  const masses = parts.map((p) => {
    let m = p.def.mass;
    if (capacity > 0 && p.def.fuel) {
      m += (fuel * FUEL_KG_PER_LITRE * p.def.fuel) / capacity;
    }
    if (units > 0 && p.def.cargoUnits) {
      m += (Math.max(cargoKg, 0) * p.def.cargoUnits) / units;
    }
    return m;
  });
  let mass = 0;
  let mx = v3(0, 0, 0);
  parts.forEach((p, i) => {
    mass += masses[i];
    mx = add(mx, scale(p.pos, masses[i]));
  });
  if (mass <= 0) {
    return {
      mass: 0,
      com: v3(0, 0, 0),
      inertia: IDENTITY,
      invInertia: IDENTITY,
    };
  }
  const com = scale(mx, 1 / mass);

  const I: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  parts.forEach((p, i) => {
    const m = masses[i];
    const { x: sx, y: sy, z: sz } = p.def.size;
    const axes = [
      qRotate(p.rot, v3(1, 0, 0)),
      qRotate(p.rot, v3(0, 1, 0)),
      qRotate(p.rot, v3(0, 0, 1)),
    ];
    const diag = [
      (m / 12) * (sy * sy + sz * sz),
      (m / 12) * (sx * sx + sz * sz),
      (m / 12) * (sx * sx + sy * sy),
    ];
    const comps = (a: Vec3) => [a.x, a.y, a.z];
    for (let k = 0; k < 3; k++) {
      const c = comps(axes[k]);
      for (let r = 0; r < 3; r++) {
        for (let q = 0; q < 3; q++) I[r * 3 + q] += diag[k] * c[r] * c[q];
      }
    }
    // Parallel axis theorem to the plane's centre of mass.
    const d = sub(p.pos, com);
    const dd = dot(d, d);
    const dc = comps(d);
    for (let r = 0; r < 3; r++) {
      for (let q = 0; q < 3; q++) {
        I[r * 3 + q] += m * ((r === q ? dd : 0) - dc[r] * dc[q]);
      }
    }
  });
  const inertia = I as Mat3;
  return { mass, com, inertia, invInertia: inverse(inertia) };
}
