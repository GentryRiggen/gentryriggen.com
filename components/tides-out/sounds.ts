import { HORN_IDS, type CarId } from "@/lib/tides-out/cars";
import { paceOf } from "@/lib/tides-out/drive";
import type { SeaId } from "@/lib/tides-out/ids";
import type { PropId } from "@/lib/tides-out/landmarks";
import { CARS, type CarLook, type Tune } from "@/lib/tides-out/looks";
import type { SurpriseId } from "@/lib/tides-out/openplay";
import type { RegionId } from "@/lib/tides-out/regions";
import type { Session, SessionEvent } from "@/lib/tides-out/session";
import { canyonMid } from "@/lib/tides-out/world";
import type { Mood, SoundId, TideSound } from "./audio/types";
import { heardAs, highOf } from "./audio/happen";
import { WONK_VOICES } from "./audio/wonk";
import { soundTitanic } from "./titanic/telling";

/** The car she is in just now, which a mystery box may have swapped. */
export interface Wearing {
  car: CarId;
  look: CarLook;
}

const SURPRISE: Partial<Record<SurpriseId, SoundId>> = {
  rain: "quackrain",
  giant: "grow",
  tiny: "shrink",
  ufo: "tractor",
  fireworks: "fireworks",
  swap: "swap",
};

/** What each loose thing is made of; the rest is stone. */
const BREAKS: Partial<Record<PropId, SoundId>> = {
  crate: "splinter",
  barrel: "splinter",
  iceblock: "shatter",
  icespike: "shatter",
  braincoral: "crumble",
};

/** Whose tune the band plays where no sea is: they borrow one. */
const BORROWED = {
  stunt: "coral",
  airport: "wrecks",
  city: "trench",
  bones: "smokers",
  castle: "coral",
  canyon: "wrecks",
} as const satisfies Record<Exclude<RegionId, SeaId>, SeaId>;
export const seaNow = (s: Session): SeaId => {
  const at = s.play?.region ?? s.world.sea.id;
  return at in BORROWED ? BORROWED[at as keyof typeof BORROWED] : (at as SeaId);
};

/** What each thing that happens sounds like. */
export function sound(
  a: TideSound,
  e: SessionEvent,
  s: Session,
  on: Wearing
): void {
  switch (e.kind) {
    case "jump":
      return a.play("jump");
    case "land":
      if (e.air > 0.35) a.play(e.hard > 0.5 ? "bigland" : "land");
      return;
    case "trick":
      a.play("trick", e.turns);
      if (e.chain > 1) a.play("combo", e.chain);
      return;
    case "botch":
      return a.play("botch");
    case "bump":
      return a.play("bump");
    case "crash":
      return a.play(BREAKS[e.what] ?? "crunch", e.n);
    case "zoom":
      return a.play("zoom", e.n);
    case "pad":
      return a.play("turbo");
    case "spout":
      return a.play("geyser");
    case "hole":
      return a.play("gulp");
    case "spat":
      return a.play("burp");
    case "float":
      return a.play("splash");
    case "pearl":
      return a.play(
        e.item === "pearl" ? "pearl" : e.item === "chest" ? "chest" : "gold",
        e.row
      );
    case "ping":
      if (s.hunt?.isAboard && !s.run) return a.play("shipwhistle");
      a.play("honk", HORN_IDS.indexOf(on.look.horn));
      return a.play("ping");
    case "echo":
      return a.play("echo", e.near);
    case "piece":
    case "secret":
      return a.play("found");
    case "count":
      return a.play("count", e.n);
    case "go":
      return a.play("go");
    case "horn":
      return a.play("horn");
    case "bank":
      return a.play("tip");
    case "gate":
      return a.play("gate");
    case "fish":
      return a.play("fish", e.n);
    case "slop":
      return a.play("splash");
    case "tip":
      return a.play("tip", e.n);
    case "dig":
      return a.play("dig");
    case "hit":
      return a.play(e.left > 0 ? "thief" : "caught");
    case "boing":
      return a.play("boing", Math.min(6, e.n));
    case "ride":
      return a.play(
        s.world.open?.rides[e.i]?.kind === "cannon" ? "cannon" : "whoosh"
      );
    case "knock":
      return a.play("smash", e.hard);
    case "topple":
      return a.play("topple", e.n);
    case "score":
      return a.play(e.what === "goal" ? "goal" : "strike");
    case "hoop":
      return a.play("trick", e.n);
    case "happen": {
      const id = heardAs(e.id, e.what);
      if (id) a.play(id, highOf(e.what));
      return;
    }
    case "wonkon":
    case "wonkoff":
      return a.wonk(e.id, e.kind === "wonkon" ? "on" : "off");
    case "wonk":
      return a.wonk(e.id, e.what, e.hard);
    case "wonkbox":
      return a.play("mystery");
    case "won":
      a.play("fireworks");
      return a.tag("win");
    case "goldgnome":
      return a.play("found");
    case "fell":
      return a.play("boing", 2);
    case "level":
      return a.play("mystery");
    case "noise":
      return a.play(e.what as SoundId, e.n);
    case "surprise": {
      a.play("mystery");
      const own = SURPRISE[e.id];
      if (own) a.play(own);
      return;
    }
    case "surpriseover":
      if (e.id === "giant") a.play("shrink");
      else if (e.id === "tiny") a.play("grow");
      else if (e.id === "swap") a.play("swap");
      return;
    case "present":
      return a.play("chest");
    case "bonk":
      return a.play("bonk", e.hard);
    case "over":
      if (e.end.isWin || e.end.stars > 0) a.tag("win");
      else a.tag("nearly");
      return;
    default:
      soundTitanic(a, e);
  }
}

/** The motor and the sea, ten times a second. */
export function hum(
  a: TideSound,
  s: Session,
  car: CarId,
  tune: Tune,
  stage: "title" | "drain" | "drive" | "garage",
  isStill: boolean
): void {
  const { drive: d, run, world: w } = s;
  if (stage === "title") a.sea(0.3);
  else if (stage === "drain")
    a.sea(Math.max(0.25, Math.min(1, (s.level + 40) / 76)));
  else if (run?.kind === "wave")
    a.sea(
      Math.max(0.25, 1 - Math.max(0, d.x - run.waveX) / 170) *
        (run.phase === "over" ? 0.5 : 1)
    );
  else if (run && s.level > -30)
    a.sea(Math.max(0.12, 0.8 - Math.max(0, d.y - s.level) / 45));
  else a.sea(0);
  const isAfloat = run?.phase === "over" && !run.end?.isWin;
  const isQuiet = s.wonk !== null && !WONK_VOICES[s.wonk.id].hasMotor;
  if (isStill || stage === "garage" || d.downT >= 0 || isAfloat || isQuiet) {
    a.motor(null);
    return;
  }
  const steep = Math.abs(w.isCanyon ? d.z - canyonMid(w.sea, d.x) : 0);
  a.motor({
    car: s.hunt?.isAboard && !run ? "big" : CARS[car].motor,
    pace: Math.min(1.4, paceOf(d) / 60),
    slide: Math.min(1, d.slide / 26),
    isAir: d.isAir,
    isTurbo: d.isTurbo || d.push > 0,
    engine: tune.speed,
    ground:
      d.depth > 0.1
        ? "wet"
        : w.ice(d.x, d.z) > 0.5
          ? "ice"
          : seaNow(s) === "smokers" || steep > 34
            ? "rock"
            : "sand",
  });
}

export function moodOf(
  stage: "title" | "drain" | "drive" | "garage",
  s: Session | null
): Mood {
  if (stage !== "drive") return stage;
  const { run } = s ?? { run: null };
  if (s?.land?.level) return "job";
  if (!run) return "free";
  if (run.phase === "count") return "job";
  const left = run.limit - run.t;
  const isHurry =
    run.kind === "treasure"
      ? left < 25
      : run.kind === "wave"
        ? s!.drive.x - run.waveX < 42
        : run.kind === "race"
          ? run.passed >= s!.world.sea.race.gates.length
          : left < 12;
  return isHurry ? "hurry" : "job";
}
