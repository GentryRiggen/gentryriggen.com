/** What the volcano's dares lay besides dams and lakes: gullies and lava. */
import { N, worldOf } from "../grid";
import { STUFF, type Field } from "../types";
import { carve, path, type Stop } from "../valleys/shaping";

/** A way for lava to run, cut into the mountain, black like the old ones. */
export function gully(field: Field, stops: readonly Stop[]): void {
  const beside = path(stops);
  const xs = stops.map((stop) => stop[0]);
  const zs = stops.map((stop) => stop[1]);
  const [west, east] = [Math.min(...xs) - 9, Math.max(...xs) + 9];
  const [north, south] = [Math.min(...zs) - 9, Math.max(...zs) + 9];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const [x, z] = [worldOf(i), worldOf(j)];
      if (x < west || x > east || z < north || z > south) continue;
      const at = j * N + i;
      const p = beside(x, z);
      const cut = carve(field.ground[at], p);
      if (cut >= field.ground[at] - 0.05) continue;
      field.ground[at] = Math.max(field.bed[at], cut);
      field.green[at] = 0;
      if (p.d > p.wide + 1.4) continue;
      field.stuff[at] = STUFF.basalt;
      field.hard[at] = 0.72;
    }
}

/** Lava `deep` along a way already, as far as the way goes. */
export function lavaIn(
  field: Field,
  way: readonly (readonly [x: number, z: number])[],
  wide: number,
  deep: number
): void {
  const beside = path(way.map(([x, z]): Stop => [x, z, 0, 0, 0]));
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const { d } = beside(worldOf(i), worldOf(j));
      if (d < wide)
        field.lava[j * N + i] = deep * Math.min(1, (wide - d) * 1.5);
    }
}

/** Lava up to `level` round a place, where the ground is lower. */
export function lavaTo(
  field: Field,
  x: number,
  z: number,
  r: number,
  level: number
): void {
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      if (Math.hypot(worldOf(i) - x, worldOf(j) - z) > r) continue;
      const at = j * N + i;
      field.lava[at] = Math.max(field.lava[at], level - field.ground[at], 0);
    }
}
