import type { Session, SessionEvent } from "@/lib/tides-out/session";
import {
  PART_KINDS,
  PARTS,
  TITANIC_WORDS as SAY,
  type PartVoice,
} from "@/lib/tides-out/titanic/parts";
import type { SoundId, TideSound } from "../audio/types";

interface Ways {
  tell: (text: string) => void;
  yell: (text: string, more?: string) => void;
  /** Long enough to read twice. */
  wordsMs: (text: string) => number;
}
let turn = 0;
let hasDropped = false;

/** What is said and shouted as she is mended. */
export function tellTitanic(e: SessionEvent, s: Session, ways: Ways): void {
  const say = (first: string, next?: string) => {
    turn += 1;
    const mine = turn;
    ways.tell(first);
    if (!next) return;
    window.setTimeout(
      () => {
        if (turn === mine) ways.tell(next);
      },
      ways.wordsMs(first) + 200
    );
  };
  switch (e.kind) {
    case "parthook": {
      const n = s.hunt?.on.length ?? 0;
      ways.yell(PART_KINDS[e.id].name);
      say(PART_KINDS[e.id].found, n < 2 ? SAY.tow : undefined);
      break;
    }
    case "partdrop":
      ways.yell("Unhooked!");
      if (!hasDropped) say(SAY.drop);
      hasDropped = true;
      break;
    case "parton":
      ways.yell("Clang!", `${e.n} of ${PARTS}`);
      // The last one is her big moment instead.
      if (e.n < PARTS)
        say(
          PART_KINDS[e.id].fact,
          e.n === 1
            ? SAY.honk
            : e.n === PARTS / 2
              ? SAY.half
              : e.n === PARTS - 1
                ? SAY.nearly
                : undefined
        );
      break;
    case "yard":
      if (e.n >= PARTS) say(SAY.ready);
      else if (e.visit === 1) say(SAY.welcome);
      else if (e.visit === 2) say(SAY.story);
      else say(e.visit % 2 ? SAY.lazy : SAY.honk);
      break;
    case "finale":
      if (e.step === "steam") turn += 1;
      if (e.step === "lights") say(SAY.finale);
      if (e.step === "wheels") ways.yell("Wheels?!");
      break;
    case "mended":
      say(SAY.ready);
      break;
    case "aboard":
      ways.yell("All aboard!");
      say(SAY.aboard);
      break;
    default:
  }
}

const VOICE: Readonly<Record<PartVoice, SoundId>> = {
  clang: "partclang",
  ding: "partding",
  toot: "parttoot",
  tick: "parttick",
  knock: "partknock",
};
const STEPS: Partial<Record<string, SoundId>> = {
  steam: "shipwhistle",
  lights: "steam",
  shake: "rivets",
  wheels: "boing",
  wave: "win",
};
/** And what it sounds like. */
export function soundTitanic(a: TideSound, e: SessionEvent): void {
  switch (e.kind) {
    case "partecho":
      return a.play(VOICE[PART_KINDS[e.id].voice], e.near);
    case "parthook":
      a.play("found");
      return a.play("chainon");
    case "partdrop":
      return a.play("chainon");
    case "parthop":
      return a.play("partclang", e.hard * 0.5);
    case "partlift":
      return a.play("crane");
    case "parton":
      a.play("rivets");
      return a.play("win");
    case "finale": {
      const id = STEPS[e.step];
      if (id) a.play(id, e.step === "wheels" ? 5 : 0);
      return;
    }
    case "aboard":
      return a.play("shipwhistle");
    case "ashore":
      return a.play("swap");
    default:
  }
}
