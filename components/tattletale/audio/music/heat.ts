import { roomAt, route, routeSecs } from "@/lib/tattletale/house/space";
import { kidRoom } from "@/lib/tattletale/kid";
import type { Round } from "@/lib/tattletale/types";

/**
 * How hot it is: one number, 0 (she is at the far end of the house) to 1 (she
 * is leaning over you), for the band to play. It is made only of what anybody
 * can see on the screen: where the two of you are, which way she faces, what
 * she is bending over, and how much you are shaking. Never of what she is
 * thinking or where she means to go next (heat.test.ts). If she walks out only
 * to look back in, the band is taken in as well.
 */

/** What she has to walk at, in units a second: only to turn time into steps. */
const PACE = 1.7;
/** Further than this many steps off is as far as it gets. */
const FAR = 13;
/** The edge of your room: outside is cooler than this, inside hotter. */
const DOOR = 0.46;

/** Steps from her to you, by the stairs; she can't come down the slide's way. */
export function stepsTo(r: Round): number {
  const { house, gran, kid } = r;
  // Somebody on the stairs is as good as at the end they are nearer.
  const legs = route(
    house,
    gran.at,
    { f: kid.at.f, x: kid.at.x },
    (l) => l.kind === "stairs" || l.kind === "steps",
    PACE
  );
  return legs ? routeSecs(house, gran.at, legs, PACE) * PACE : FAR;
}

const clamp = (v: number): number => Math.max(0, Math.min(1, v));

export function heatOf(r: Round): number {
  if (r.phase !== "hunt") return 0;
  const { gran, kid, house } = r;
  const d = gran.doing;
  const steps = stepsTo(r);
  const isHere =
    !gran.at.link && !kid.at.link && roomAt(house, gran.at).id === kidRoom(r);
  const gap = Math.abs(gran.at.x - kid.at.x);
  if (!isHere) {
    const near = clamp(1 - steps / FAR);
    return Math.pow(near, 1.2) * (DOOR - 0.05) + kid.giggle * near * 0.05;
  }
  const isComing =
    Math.sign(kid.at.x - gran.at.x) === gran.at.face || gap < 0.4;
  const near = Math.pow(clamp(1 - gap / 5.5), 1.3);
  let heat = DOOR + 0.05 + near * 0.24 + (isComing ? 0.05 : 0);
  // Bending over you, sitting on you, staring at you: all in plain sight.
  const you = r.things.length;
  const isYou =
    ((d.do === "lean" || d.do === "poke") &&
      (d.target === you || (kid.spot !== null && d.target === kid.spot))) ||
    ((d.do === "use" || d.do === "stare") && d.key === you) ||
    (d.do === "eye" && d.key === you) ||
    (d.do === "check" && d.spot === kid.spot);
  if (isYou)
    heat = Math.max(heat, d.do === "stare" || d.do === "eye" ? 0.9 : 0.97);
  else if ((d.do === "lean" || d.do === "poke" || d.do === "check") && gap < 2)
    // Or over the thing beside you, which is nearly as bad.
    heat += 0.06;
  return clamp(heat + kid.giggle * 0.08);
}

/** She has seen you and is after you; as often as it happens, and not after. */
export const isChase = (r: Round): boolean =>
  r.phase === "hunt" &&
  (r.gran.doing.do === "gasp" || r.gran.doing.do === "chase");
