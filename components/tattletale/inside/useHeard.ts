"use client";

import { useCallback, useRef } from "react";
import type { Happened } from "@/lib/tattletale/inside/types";
import type { TattleSound } from "../audio/tattleSound";
import { earsOf } from "./ears";
import type { Play } from "./engine/play";
import type { Stage } from "./engine/Stage";
import type { PlaceSounds, Says } from "./places/types";

const STRIDE = 0.33;
/** Seconds between one thing she calls out and the next. */
const CALLS = 13;

const standsAt = (sound: TattleSound, pan: number, gain: number) => {
  sound.gran = { pan, gain };
};

/**
 * What a round sounds like: the steps of whoever looks, coming and going, what
 * they say to themselves, and the band as near as they are. Asked every frame.
 */
export function useHeard(
  sound: TattleSound
): (stage: Stage, play: Play, place: PlaceSounds, dt: number) => void {
  const was = useRef({
    phase: "",
    n: 0,
    gone: 0,
    x: 0,
    z: 0,
    doing: "",
    call: 7,
    told: 0,
    tick: 0,
  });

  return useCallback(
    (stage, play, { says, noises, isCounting }, dt) => {
      const o = was.current;
      const { seen, doing } = play;
      // A friend who seeks can do their own talking.
      const say = (what: Says, isBig?: boolean) => {
        const cue = says[what];
        if (cue && doing !== undefined) sound.say(cue, isBig);
      };
      const make = (
        what: keyof PlaceSounds["noises"],
        at: number,
        gain: number,
        after = 0
      ) => {
        const noise = noises[what];
        if (noise)
          sound.noise(noise, at, gain * ears.gain, after, ears.isWalled);
      };
      const eye = seen.seekers[0]?.eye;
      const me = stage.hand.pose;
      if (!eye) return;
      const ears = earsOf(stage, eye, me);
      const { pan } = ears;
      const gap = Math.hypot(eye.x - me.x, eye.z - me.z);
      const near = Math.max(0, 1 - gap / 4.5);
      if (seen.phase !== o.phase) {
        o.phase = seen.phase;
        o.tick = 0;
        if (seen.phase === "hide") {
          sound.play("plan");
          say("hide");
          o.n = 0;
        }
        if (seen.phase === "count") sound.play("count");
        if (seen.phase === "seek") {
          say("come", true);
          make("come", 0, 0.8);
          sound.play("hunt");
          o.call = 9;
          o.x = eye.x;
          o.z = eye.z;
        }
        if (seen.phase === "over") {
          const isFound = seen.player.role === "hide" && seen.player.isFound;
          standsAt(sound, 0, 0.95);
          sound.play(isFound ? "lost" : "won");
          make(isFound ? "won" : "lost", 0, 0.7);
          say(isFound ? "won" : "lost", true);
        }
      }
      if (seen.phase === "count") {
        o.tick += dt;
        const n = Math.floor(o.tick) + 1;
        if (n !== o.told && n <= 4) {
          o.told = n;
          if (isCounting && doing !== undefined) sound.count(n);
          else sound.noise(noises.count, 0, 0.5);
        }
        sound.heat(0.2, Math.min(1, o.tick / 4));
        return;
      }
      o.told = 0;
      if (seen.phase !== "seek") return;
      standsAt(sound, pan * 0.7, (0.55 + near * 0.4) * (0.4 + 0.6 * ears.gain));
      sound.heat(near * near, 0);
      o.gone += Math.hypot(eye.x - o.x, eye.z - o.z);
      o.x = eye.x;
      o.z = eye.z;
      if (o.gone > STRIDE) {
        o.gone = 0;
        make("step", pan, 0.3 + near * 0.7);
      }
      if (doing !== undefined && doing !== o.doing) {
        if (doing === "stare") {
          make("stare", pan, 0.5);
          if (!sound.isSpeaking) say("stare");
        }
        o.doing = doing ?? "";
      }
      for (const h of seen.happened as Happened[]) {
        if (h.n <= o.n) continue;
        o.n = h.n;
        if (h.what === "noise") {
          sound.noise("squeak", 0, 1);
          make("heard", pan, 0.6);
          say("heard", true);
        }
        if (h.what === "poke") make("poke", pan, 0.9, 0.15);
        if (h.what === "wrong") {
          make("wrong", pan, 0.7);
          say("wrong", true);
        }
        if (h.what === "found" || h.what === "caught") {
          make("found", pan, 0.9);
          sound.noise("caught", 0, 0.8);
          say("found", true);
        }
      }
      o.call -= dt;
      if (o.call <= 0 && !sound.isSpeaking && doing === "walk") {
        o.call = CALLS;
        make("call", pan, 0.5);
        say("call");
      }
    },
    [sound]
  );
}
