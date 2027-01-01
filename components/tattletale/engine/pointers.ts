import { KINDS } from "@/lib/tattletale/kinds";
import type { Game } from "./Game";
import { bodyPoint, floorY, thingPoint } from "./layout";

/** For tests: where on the screen things are. */
export const pointers = (g: Game) => {
  const v = { x: 0, y: 0, z: 0 };
  return {
    /** A thing by its key; -5 is you. */
    at(key: number) {
      const r = g.round!;
      const t = r.things.find((o) => o.key === key);
      const kind = t?.kind ?? r.kid.as;
      if (t || r.kid.as) thingPoint(r.house, kind, t ?? r.kid.at, v);
      else bodyPoint(r.house, r.kid.at, v);
      const tall = kind ? KINDS[kind].tall : 1.1;
      return g.eye.toScreen(v.x, v.y + tall / 2, v.z);
    },
    spot(id: string) {
      const s = g.round!.house.spots.find((o) => o.id === id)!;
      return g.eye.toScreen(
        s.x,
        floorY(s.f) + (s.kind === "bed" ? 0.25 : 1),
        -0.9
      );
    },
  };
};
