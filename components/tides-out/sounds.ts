import type { Session, SessionEvent } from "@/lib/tides-out/session";
import { partLevel, type Progress } from "@/lib/tides-out/progress";
import { paceOf } from "@/lib/tides-out/drive";
import { canyonMid } from "@/lib/tides-out/world";
import type { Mood, TideSound } from "./audio/types";

let honks = 0;

/** What each thing that happens sounds like. */
export function sound(a: TideSound, e: SessionEvent): void {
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
      a.play("honk", (honks += 1));
      return a.play("ping");
    case "echo":
      return a.play("echo", e.near);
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
    case "over":
      if (e.end.isWin || e.end.stars > 0) a.tag("win");
      else a.tag("nearly");
      return;
    default:
  }
}

/** The motor and the sea, ten times a second. */
export function hum(
  a: TideSound,
  s: Session,
  p: Progress,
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
  if (isStill || stage === "garage" || d.downT >= 0 || isAfloat) {
    a.motor(null);
    return;
  }
  const steep = Math.abs(w.isCanyon ? d.z - canyonMid(w.sea, d.x) : 0);
  a.motor({
    pace: Math.min(1.4, paceOf(d) / 60),
    slide: Math.min(1, d.slide / 26),
    isAir: d.isAir,
    isTurbo: d.isTurbo || d.push > 0,
    engine: partLevel(p, "engine"),
    ground:
      d.depth > 0.1
        ? "wet"
        : w.ice(d.x, d.z) > 0.5
          ? "ice"
          : w.sea.id === "smokers" || steep > 34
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
