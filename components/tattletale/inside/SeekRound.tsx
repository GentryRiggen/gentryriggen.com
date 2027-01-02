"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { placeOf } from "@/lib/tattletale/inside/places";
import { thingOf } from "@/lib/tattletale/inside/session";
import type { Seen } from "@/lib/tattletale/inside/types";
import { useCaption, useTattleSound } from "../audio/useTattleSound";
import { DISPLAY, SHADE } from "../ui/style";
import type { Play } from "./engine/play";
import type { Moment, Stage } from "./engine/Stage";
import Hint, { isHint } from "./ui/Hint";
import Next from "./ui/Next";
import Poker from "./ui/Poker";
import Snaps, { type Snap } from "./ui/Snaps";
import { ANSWER, answerFor, speedOf } from "./answers";
import { earsOf } from "./ears";
import { Nearest } from "./nearest";
import { useAlbum } from "./useAlbum";
import { useInOut } from "./useInOut";
import { useKeys } from "./useKeys";
import type { Staged } from "./useStage";

interface SeekRoundProps {
  play: Play;
  staged: Staged;
  /** Another one, once this is over. */
  onAgain: () => void;
  /** The same place again, the other way round: then the end has both. */
  onOther?: () => void;
  ending?: ReactNode;
}

/** Everybody who hid: with one left over, they hid too well. */
const foundAll = ({ hiders }: Seen): boolean => hiders.every((h) => h.isFound);

const LATE = 0.15;
/** An answer stays as long as it takes to read it. */
const SAID_MS = 2600;
/** Whoever hides, off to one side and the other while you count. */
const SCURRY = [-0.2, 0.3, 0.6, 0.8] as const;

/** A round for whoever seeks: through your eyes, or the dark house outside. */
export default function SeekRound({
  play,
  staged,
  onAgain,
  onOther,
  ending,
}: SeekRoundProps) {
  const { stage, booth, made, listen } = staged;
  const [seen, setSeen] = useState<Seen>(play.seen);
  const sound = useTattleSound();
  const caption = useCaption();
  const { album, learn } = useAlbum();

  const Over = made.current?.Over;
  const inOut = useInOut(stage, "seek");
  const isIn = inOut.view === "eyes";
  const place = placeOf(seen.room);
  const [canPoke, setCanPoke] = useState(false);
  const [end, setEnd] = useState<Snap[] | null>(null);
  const late = useRef(0);
  // Whoever comes back in the middle of one isn't played what they missed.
  const [{ happened }] = useState(play.seen);
  const heard = useRef({
    n: happened[happened.length - 1]?.n ?? 0,
    phase: "",
    gone: 0,
    count: 0,
    told: 0,
  });
  const went = useRef(new Nearest());
  /** Which answer is next, and the one that is being given. */
  const answers = useRef(Math.floor(Math.random() * 8));
  const [said, setSaid] = useState<string | null>(null);
  const saidFor = useRef(0);
  useEffect(() => () => window.clearTimeout(saidFor.current), []);
  const poke = () => {
    const t = stage.current?.aimed;
    if (!t) return;
    play.send({ poke: t.key });
  };
  const keys = useKeys(stage, {
    peek: () => undefined,
    inOut: () => inOut.go(isIn ? "out" : "eyes"),
    click: poke,
    other: () => undefined,
    back: () => undefined,
  });

  useEffect(() => {
    const moment = (m: Moment) => {
      if (inOut.hear(m)) sound.noise("cloth", 0, 0.4);
      if (m.what === "look") learn("turn");
      if (m.what !== "go") return;
      sound.noise(m.isOk ? "tap" : "clack", 0, 0.35);
      if (m.isOk) learn("go");
    };
    const frame = (s: Stage, dt: number) => {
      const now = play.seen;
      const h = heard.current;
      if (now.phase === "seek") keys(s, dt);
      if (now.phase !== h.phase) {
        h.phase = now.phase;
        if (now.phase === "count") sound.play("count");
        if (now.phase === "seek") {
          sound.play("hunt");
          const cue = made.current?.sounds.says.seek;
          if (cue) sound.say(cue);
        }
        if (now.phase === "over") {
          sound.play(foundAll(now) ? "won" : "lost");
          const tale = made.current?.tale?.(now);
          if (tale) sound.say(tale.say, true);
          if (booth.current) {
            const it = now.hiders.find((h) => !h.isFound) ?? now.hiders[0];
            const thing = thingOf(now, it.key);
            const snaps: Snap[] = [
              {
                id: "them",
                photo: booth.current.of(thing),
                words:
                  tale?.photo ??
                  (it.isFound ? "Right here!" : "Right here, all along!"),
              },
            ];
            const near = it.isFound ? null : went.current.to(s.room, thing);
            if (near)
              snaps.push({
                id: "close",
                photo: booth.current.from(near.eye, thing),
                words: "You were this close!",
              });
            setEnd(snaps);
          }
        }
      }
      if (now.phase === "count") {
        // They count, out loud; and somebody scurries off.
        h.count += dt;
        const n = Math.floor(h.count) + 1;
        const { sounds } = made.current!;
        if (n !== h.told && n <= 4) {
          h.told = n;
          if (sounds.isCounting) sound.count(n);
          else sound.noise(sounds.noises.count, 0, 0.5);
          sound.noise("tiptoe", SCURRY[n - 1], 0.5, 0.35);
          sound.noise("tiptoe", SCURRY[n - 1], 0.35, 0.6);
          if (n === 3) sound.noise("giggle", 0.5, 0.35, 0.3);
        }
      }
      if (now.phase === "seek") {
        sound.heat(0.25, 0);
        went.current.go(s.walker.eye, dt);
      }
      if (s.walker.input.walk) {
        h.gone += dt;
        if (h.gone > 0.34) {
          h.gone = 0;
          sound.noise("tiptoe", 0, 0.45);
        }
      }
      for (const e of now.happened) {
        if (e.n <= h.n) continue;
        h.n = e.n;
        if (e.what === "poke") sound.noise("poke", 0, 0.9, 0.15);
        if (e.what === "wrong") {
          // It was only a thing, and it has something to say about that.
          const { version, words } = answerFor(answers.current);
          answers.current += 1;
          const { kind } = thingOf(now, e.key);
          sound.noise("squeak", 0, 0.5);
          sound.say(ANSWER, true, version, speedOf(now.room, kind));
          setSaid(words);
          window.clearTimeout(saidFor.current);
          saidFor.current = window.setTimeout(() => setSaid(null), SAID_MS);
        }
        if (e.what === "found") sound.noise("giggle", 0, 1);
        if (e.what === "noise") {
          const { pan, gain, wall } = earsOf(s, e, s.walker.eye);
          const { heard } = made.current!.sounds.noises;
          sound.noise(heard ?? "squeak", pan, gain, 0, wall);
        }
      }
      late.current += dt;
      if (now.phase === seen.phase && late.current < LATE) return;
      late.current = 0;
      setSeen(now);
      setCanPoke(s.aimed !== null);
    };
    listen({ moment, frame });
  });

  useEffect(() => {
    // You open your eyes in there, unless you would rather be outside.
    stage.current!.setView(inOut.liked, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- as it begins
  }, []);

  const isWon = foundAll(seen);
  return (
    <div data-phase={seen.phase} className="contents">
      {seen.phase === "seek" && !said && (
        <Hint
          of={["go", "turn"]}
          known={album.known}
          sound={sound}
          caption={caption}
          className="bottom-24 max-md:bottom-32 short:bottom-16"
        />
      )}
      {seen.phase !== "over" && (
        <Poker
          seen={seen}
          isIn={isIn}
          place={place.whole}
          canPoke={canPoke}
          onOut={() => inOut.go("out")}
          onPoke={poke}
          caption={said ?? (isHint(caption) ? null : caption)}
        />
      )}
      {seen.phase === "seek" && Over && (
        <Over play={play} seen={seen} stage={stage} />
      )}
      {seen.phase === "over" && (
        <div
          data-testid="tale"
          data-won={isWon}
          className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-[rgba(8,10,20,.72)] p-6 short:gap-2 short:p-3"
        >
          <h2
            className={`text-5xl max-sm:text-4xl short:text-3xl ${DISPLAY} ${SHADE}`}
          >
            {made.current?.tale?.(seen)?.title ??
              (isWon ? "Found!" : "They hid too well!")}
          </h2>
          {end && <Snaps of={end} isOn isOver={!!ending} />}
          {ending}
          <Next
            again="Seek again"
            other="My turn to hide"
            {...{ onAgain, onOther }}
          />
        </div>
      )}
    </div>
  );
}
