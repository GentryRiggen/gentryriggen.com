"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { BattleEvent, BattleState } from "@/lib/hardpoint/battle/types";
import {
  type ChatterState,
  type Expression,
  type Trigger,
  NONE_FELLED,
  QUIET,
  countFelled,
  nextLine,
  reactionFor,
  restingExpression,
  triggersFor,
  turnKey,
} from "@/lib/hardpoint/commander/chatter";
import type { Commander } from "@/lib/hardpoint/commander/commanders";
import {
  type Rival,
  grudgeCard,
  grudgeLine,
  showsCard,
} from "@/lib/hardpoint/commander/rivals";
import {
  nextUp,
  readHeard,
  withHeard,
  writeHeard,
} from "@/lib/hardpoint/commander/heard";
import { brokenOff } from "@/lib/hardpoint/voice/reveal";
import { battleSpeech, isSpoken } from "@/lib/hardpoint/voice/spoken";
import {
  hushLine,
  isSpeaking,
  loadLines,
  speakLine,
  type Spoken,
} from "../audio/commanderVoice";
import { playSound } from "../audio/sound";

/** How long a line stays up. */
export const BUBBLE_MS = 2600;
/** They let the hit they're talking about land first. */
const BEFORE_VOICE_S = 0.2;
/** A spoken line's bubble outlasts the voice by this. */
const AFTER_VOICE_MS = 700;
/** This close to done as the battle ends, they get to finish (0.62.1). */
const LAST_WORD_S = 0.6;
/** The winner, still talking, fades out under the film instead. */
const FADE_S = 0.2;
/** How long the tap-to-read card stays up. */
export const CARD_MS = 4500;
/** How long a reaction face holds before they settle back. */
export const REACTION_MS = 2600;

export interface Bubble {
  id: number;
  text: string;
  /** "line": something they said; "card": who they are (tapped). */
  kind: "line" | "card";
  /** Being said out loud: the words keep time with it (0.58.0). */
  voice: Spoken | null;
}

interface UseChatterOptions {
  commander: Commander | null;
  battle: BattleState;
  /** The Commander chatter setting: lines only (faces change either way). */
  isChatterOn: boolean;
  /** What they remember of your last battle (0.27.0). */
  rival?: Rival;
  /** How often you have beaten them: which last words they have ready. */
  beaten?: number;
  /** How often they have beaten you: the same, over your loss. */
  lost?: number;
}

/**
 * The commander's side of a battle: their face and their speech bubble.
 * `react` takes each action's events; the rate limit and the line picks are
 * lib/hardpoint/commander/chatter.ts, and each line is the next you haven't
 * heard (0.62.0, lib/hardpoint/commander/heard.ts).
 */
export function useChatter({
  commander,
  battle,
  isChatterOn,
  rival,
  beaten = 0,
  lost = 0,
}: UseChatterOptions) {
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const [reaction, setReaction] = useState<{
    id: number;
    expression: Expression;
  } | null>(null);
  const chatter = useRef<ChatterState>(QUIET);
  const felled = useRef(NONE_FELLED);
  const actions = useRef(0);
  /** The card that beat them last time: turned up, then spoken about. */
  const grudge = useRef<"waiting" | "shown" | "said">("waiting");
  const nextId = useRef(1);
  const timers = useRef(new Set<number>());
  /** The last line they started, said or cut short. */
  const saying = useRef<Bubble | null>(null);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((t) => window.clearTimeout(t));
      hushLine();
    };
  }, []);

  // Their voice for this battle, the end included (0.45.0).
  const id = commander?.id;
  useEffect(() => {
    if (id && isChatterOn)
      loadLines(id, battleSpeech(id, readHeard(), beaten, lost));
  }, [id, isChatterOn, beaten, lost]);

  /** Their next line about a moment, now heard; the ones after it load. */
  const take = useCallback(
    (trigger: Trigger): string => {
      if (!id) return "";
      const heard = readHeard();
      const text = nextUp(heard, id, trigger);
      const next = withHeard(heard, id, trigger);
      writeHeard(next);
      if (isSpoken(trigger))
        loadLines(id, [
          nextUp(next, id, trigger),
          nextUp(next, id, trigger, 1),
        ]);
      return text;
    },
    [id]
  );

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
  }, []);

  const show = useCallback(
    (text: string, kind: Bubble["kind"]) => {
      if (!commander) return;
      const id = nextId.current++;
      let ms = kind === "card" ? CARD_MS : BUBBLE_MS;
      let voice: Spoken | null = null;
      if (kind === "card") {
        hushLine();
      } else {
        voice = speakLine(commander.id, text, BEFORE_VOICE_S);
        if (voice) {
          const said = (BEFORE_VOICE_S + voice.seconds) * 1000;
          ms = Math.max(ms, said + AFTER_VOICE_MS);
        } else playSound("blip");
      }
      saying.current = { id, text, kind, voice };
      setBubble(saying.current);
      later(() => setBubble((b) => (b?.id === id ? null : b)), ms);
    },
    [commander, later]
  );

  /**
   * The battle ended while they were talking (0.62.1): the blow that kills
   * their Walker takes their radio with it, part way through a word. If they
   * won, they just fade out under the film.
   */
  const breakOff = useCallback((isTheirs: boolean) => {
    const line = saying.current;
    saying.current = null;
    if (!line?.voice || !isSpeaking()) return hushLine();
    const at = line.voice.heard() ?? 0;
    if (line.voice.seconds - at <= LAST_WORD_S) return;
    hushLine(isTheirs ? undefined : FADE_S);
    if (isTheirs) playSound("dropout");
    const text = isTheirs ? brokenOff(line.text, line.voice.starts, at) : "";
    setBubble((b) =>
      b?.id === line.id ? (text ? { ...line, text, voice: null } : null) : b
    );
  }, []);

  /** One action happened: maybe a new face, maybe a line. */
  const react = useCallback(
    (events: readonly BattleEvent[], after: BattleState, isQuick: boolean) => {
      if (!commander) return;
      actions.current += 1;
      const turn = turnKey(after);
      const triggers = triggersFor(
        events,
        after,
        chatter.current.said,
        felled.current
      );
      felled.current = countFelled(felled.current, events, turn);
      const card = grudgeCard(rival);
      const isGrudge =
        !!card && grudge.current === "waiting" && showsCard(events, card);
      if (isGrudge) grudge.current = "shown";
      const face = isGrudge ? "rattled" : reactionFor(triggers);
      if (face) {
        const id = nextId.current++;
        setReaction({ id, expression: face });
        later(() => setReaction((r) => (r?.id === id ? null : r)), REACTION_MS);
      }
      if (after.winner) return breakOff(after.winner === "player");
      // Fast-forwarded turns stay quiet (a skipped line is said later).
      if (!isChatterOn || isQuick) return;
      // Once a battle, ahead of everything else they could say.
      if (card && grudge.current === "shown") {
        grudge.current = "said";
        chatter.current = {
          ...chatter.current,
          lastAction: actions.current,
          lastTurn: turn,
        };
        show(grudgeLine(commander.id, card, after.seed), "line");
        return;
      }
      const { trigger, state } = nextLine(
        chatter.current,
        triggers,
        actions.current,
        turn,
        isSpeaking()
      );
      chatter.current = state;
      if (trigger) show(take(trigger), "line");
    },
    [breakOff, commander, isChatterOn, later, rival, show, take]
  );

  /** A line for `trigger` now, past the rate limit (test hooks). */
  const say = useCallback(
    (trigger: Trigger) => {
      if (!commander) return;
      show(take(trigger), "line");
    },
    [commander, show, take]
  );

  /** The chip was tapped: who they are, or put it away again. */
  const toggleCard = useCallback(() => {
    if (!commander) return;
    if (bubble?.kind === "card") {
      setBubble(null);
      return;
    }
    show(take("idle"), "card");
  }, [bubble, commander, show, take]);

  /** The page hid: drop what's showing. */
  const clear = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current.clear();
    hushLine();
    setBubble(null);
    setReaction(null);
  }, []);

  const expression: Expression = battle.winner
    ? restingExpression(battle)
    : (reaction?.expression ?? restingExpression(battle));

  return { bubble, expression, react, say, toggleCard, clear };
}
