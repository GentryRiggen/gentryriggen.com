"use client";

import { useEffect, useRef, useState } from "react";
import { applyAudioSession } from "@/components/game-audio/audioSession";
import { useResilientAudio } from "@/components/game-audio/useResilientAudio";
import type { Now } from "@/lib/tattletale/net/together";
import { ALL_CLIPS } from "@/lib/tattletale/voice/clips";
import type { HouseCue } from "@/lib/tattletale/voice/script";
import { tattleSession } from "../audio/onSilent";
import { createSpeaker } from "../audio/speaker";
import { tattleChannels } from "../audio/useTattleSound";

/**
 * The house reads out what these screens say, for whoever can't read it yet.
 * A line with no recording is only on the screen.
 */

export interface Told {
  cue: HouseCue;
  /** The same cue again is only said again under another name. */
  as: string;
  /** Once in a visit, and not each time it is true again. */
  isOnce?: boolean;
  /** May wait for what is being said, and is no use much later. */
  isPatient?: boolean;
}

const told = (cue: HouseCue, more: Partial<Told> = {}): Told => ({
  cue,
  as: cue,
  ...more,
});

/** What there is to say about where we are; null for nothing new. */
export function tellingOf(now: Now, isWaiting: boolean): Told | null {
  const { where, room, me, left, note } = now;
  if (where.at === "front")
    return told(where.trouble ? `net-${where.trouble}` : "net-front");
  if (where.at === "back") return told("net-back");
  if (where.at === "joining") {
    if (where.isLooking) return told("net-looking");
    return told(where.trouble ? `net-${where.trouble}` : "net-type");
  }
  if (!room) return null;
  const { players, stage, seeker, round, loading } = room;
  if (isWaiting) return told("net-wait");
  if (note) return told(`net-${note}`);
  if (where.at === "making") {
    if (players.length > 1)
      return told("net-came", { as: `came ${players.length}` });
    if (!where.isUp) return where.isNew ? null : told("net-making");
    return where.isNew
      ? told("net-new", { as: where.number })
      : told("net-number", { isPatient: true });
  }
  if (stage === "lobby") {
    if (left !== null) return told("net-left", { as: `left ${left}` });
    return me === 0 ? null : told("net-in");
  }
  if (stage === "over") return null;
  if (loading.length > 0) return told("net-loading");
  return told(me === seeker ? "net-look" : "net-hide", {
    as: `round ${round}`,
    isOnce: true,
  });
}

/** Quick things are over before anybody could say them. */
const SOON_MS: Partial<Record<HouseCue, number>> = {
  "net-loading": 1200,
  "net-looking": 700,
  "net-wait": 500,
};

export function useTelling(what: Told | null): void {
  const audio = useResilientAudio({ session: tattleSession });
  const isOn = tattleChannels.voice.useValue();
  const [speaker] = useState(() =>
    createSpeaker(
      () => (tattleChannels.voice.get() ? audio.engine() : null),
      () => ({ pan: 0, gain: 0.95 }),
      () => {}
    )
  );
  const said = useRef(new Set<string>());
  useEffect(() => {
    if (!isOn) speaker.hush();
  }, [isOn, speaker]);
  useEffect(() => {
    applyAudioSession(tattleSession());
    speaker.loadAll(ALL_CLIPS.filter((file) => file.includes("/net-")));
    const quiet = () => {
      if (document.visibilityState === "hidden") speaker.hush();
    };
    document.addEventListener("visibilitychange", quiet);
    return () => {
      document.removeEventListener("visibilitychange", quiet);
      speaker.hush();
      applyAudioSession();
    };
  }, [speaker]);

  const { cue, as, isOnce = false, isPatient = false } = what ?? {};
  useEffect(() => {
    if (!cue || !as || (isOnce && said.current.has(as))) return;
    const timer = setTimeout(() => {
      said.current.add(as);
      speaker.say(cue, !isPatient);
    }, SOON_MS[cue] ?? 60);
    return () => clearTimeout(timer);
  }, [cue, as, isOnce, isPatient, speaker]);
}
