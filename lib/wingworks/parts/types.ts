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
  | "cargo-box";

/** Part-local; `normal` points out of the part. */
export interface Socket {
  id: string;
  pos: Vec3;
  normal: Vec3;
  mirror?: string;
}

/** Lift acts along `normal`; `chord` is the leading direction. */
export interface SurfaceDef {
  area: number;
  normal: Vec3;
  chord: Vec3;
  aspect: number;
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
  /** 1-4 rotations about the mount normal, 360/poses apart. */
  poses: number;
  /** Body drag, Cd times area, m^2. */
  dragArea: number;
  /** Impact speed (m/s) it survives. */
  strength: number;
  surface?: SurfaceDef;
  engine?: EngineDef;
  /** Litres. */
  fuel?: number;
  wheel?: { radius: number };
  cargoUnits?: number;
  /** Every cockpit also holds 1 cargo unit. */
  cockpit?: true;
  unlockStars: number;
}
