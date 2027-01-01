import { advance, roomAt, route } from "./house/space";
import { DT, type Say } from "./kid";
import type { Dog, House, Place, Round } from "./types";

/** Biscuit can't keep a secret. He likes you, and his ball better. */

const TROT = 1.9;
const NOSE = 6;

export function stepDog(r: Round, say: Say): void {
  const { dog, kid, house } = r;
  if (!dog || r.phase !== "hunt") return;
  dog.wait -= DT;
  if (dog.wait <= 0) {
    dog.wait = 0.8;
    const isNear = (p: Place, far: number) =>
      p.f === dog.at.f && Math.abs(p.x - dog.at.x) < far;
    const isHome = kid.at.link !== null;
    let to: Place = house.basket;
    dog.hasBall = false;
    if (r.ball && isNear(r.ball, NOSE + 2)) {
      to = { f: r.ball.f, x: r.ball.x + 0.2 };
      dog.hasBall = true;
    } else if (!isHome && isNear(kid.at, NOSE)) {
      const side = dog.at.x < kid.at.x ? -1 : 1;
      to = { f: kid.at.f, x: kid.at.x + side * 0.55 };
    }
    dog.legs = route(house, dog.at, to, (l) => l.kind === "stairs", TROT) ?? [];
  }
  const out = advance(house, dog.at, dog.legs, TROT, DT);
  if (out.door !== null) r.doors[out.door].swing = 0.4;
  const room = roomAt(house, dog.at).id;
  const isByYou =
    !kid.at.link &&
    kid.at.f === dog.at.f &&
    Math.abs(kid.at.x - dog.at.x) < 0.9 &&
    roomAt(house, kid.at).id === room;
  const isByBall = Boolean(
    r.ball && Math.abs(r.ball.x - dog.at.x) < 0.5 && r.ball.f === dog.at.f
  );
  const isWagging = !dog.at.link && out.moved < 1e-6 && (isByYou || isByBall);
  if (isWagging && !dog.isWagging)
    say({ is: "wag", at: { f: dog.at.f, x: dog.at.x } });
  dog.isWagging = isWagging;
  if (isWagging && isByYou && !dog.hasBall)
    dog.at.face = kid.at.x > dog.at.x ? 1 : -1;
}

/** Asleep in his basket until the hunt begins. */
export const dogIn = (house: House): Dog => ({
  at: { ...house.basket, link: null, t: 0, face: 1 },
  legs: [],
  isWagging: false,
  hasBall: false,
  wait: 0,
});
