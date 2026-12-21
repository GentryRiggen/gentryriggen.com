import type { Vec3 } from "../math";

export type PartGroup =
  "body" | "wings" | "tail" | "engines" | "fuel" | "gear" | "cargo" | "clever";

export type PartId =
  | "cockpit"
  | "fuselage"
  | "nose-cone"
  | "tail-cone"
  | "wing-small"
  | "wing-big"
  | "tail-fin"
  | "tailplane"
  | "propeller"
  | "tank-small"
  | "wheels-small"
  | "cargo-box"
  | "cockpit-big"
  | "fuselage-long"
  | "wedge"
  | "wing-delta"
  | "wing-biplane"
  | "fin-big"
  | "twin-prop"
  | "jet"
  | "tank-big"
  | "tank-wing"
  | "wheels-big"
  | "skid"
  | "cargo-big"
  | "balloon"
  | "booster"
  | "parachute"
  | "floats";

/** The two cockpits a plane can be built around. */
export type CockpitId = "cockpit" | "cockpit-big";

/** Part-local; `normal` points out of the part. */
export interface Socket {
  id: string;
  pos: Vec3;
  normal: Vec3;
  mirror?: string;
  /**
   * Part-local x of the parent's drawn leading edge at this socket (a swept
   * wing's edge is far behind its box front). A facing engine that doesn't
   * face along the plane slides forward until its back is here; without it,
   * to the front of the parent's whole box.
   */
  front?: number;
}

/** Lift acts along `normal`; `chord` is the leading direction. */
export interface SurfaceDef {
  area: number;
  normal: Vec3;
  chord: Vec3;
  aspect: number;
  /** Stall angle, degrees; default 14. */
  stallDeg?: number;
}

/** Thrust in N, part-local `dir`, `burn` is litres per second at full. */
export interface EngineDef {
  kind: "prop" | "jet";
  thrust: number;
  dir: Vec3;
  burn: number;
}

export interface PartDef {
  id: PartId;
  group: PartGroup;
  /** Full box in metres, centred on the part's origin. */
  size: Vec3;
  /** Dry mass, kg. */
  mass: number;
  /**
   * Where the part attaches (null only for cockpits). Its id may match one
   * of `sockets` (a fuselage's "front"), which is then never offered free.
   */
  mount: Socket | null;
  sockets: Socket[];
  /**
   * 1-4 rotations, 360/poses apart: about the mount normal, or for a
   * `facing` part about the plane's up.
   */
  poses: number;
  /**
   * A facing part keeps the plane's forward (+X) and up (+Y) on any socket
   * (a pose only turns it about up): a propeller always thrusts along the
   * plane, wheels stay wheels-down and tanks stay level. It still sits
   * against its socket, the face of its box touching the socket point.
   */
  facing?: "plane";
  /** Body drag, Cd times area, m^2. */
  dragArea: number;
  /** Impact speed (m/s) it survives. */
  strength: number;
  surface?: SurfaceDef;
  engine?: EngineDef;
  /** Litres. */
  fuel?: number;
  /** `rough`: rolls on grass as on a runway and takes harder hits. */
  wheel?: { radius: number; rough?: true };
  /** Upward push at sea level, N; falls off with height (sim/clever.ts). */
  balloon?: { lift: number };
  /** Thrust N for `burn` seconds along `dir`, then drops off. */
  booster?: { thrust: number; burn: number; dir: Vec3 };
  /** Opens on its button: drag area m^2 (Cd x area) when open. */
  chute?: { dragArea: number };
  /** Lands and rolls on water; slides on land. */
  float?: { buoyancy: number };
  /** Ground contact that slides like a ski (counts as landing gear). */
  skid?: true;
  cargoUnits?: number;
  /** Every cockpit also holds 1 cargo unit. */
  cockpit?: true;
  unlockStars: number;
}
