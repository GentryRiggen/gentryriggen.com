"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { BattleEvent, BattleState } from "@/lib/hardpoint/battle/types";
import {
  type ChatterState,
  type Expression,
  type Trigger,
  QUIET,
  lineFor,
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
import { battleSpeech } from "@/lib/hardpoint/voice/spoken";
import {
  hushLine,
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
}

/**
 * The commander's side of a battle: their face and their speech bubble.
 * `react` takes each action's events; the rate limit and the line picks are
 * lib/hardpoint/commander/chatter.ts, so a reload says the same things.
 */
export function useChatter({
  commander,
  battle,
  isChatterOn,
  rival,
  beaten = 0,
}: UseChatterOptions) {
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const [reaction, setReaction] = useState<{
    id: number;
    expression: Expression;
  } | null>(null);
  const chatter = useRef<ChatterState>(QUIET);
  const actions = useRef(0);
  /** The card that beat them last time: turned up, then spoken about. */
  const grudge = useRef<"waiting" | "shown" | "said">("waiting");
  const taps = useRef(0);
  const nextId = useRef(1);
  const timers = useRef(new Set<number>());

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((t) => window.clearTimeout(t));
      hushLine();
    };
  }, []);

  // Their voice for this battle, the end included (0.45.0).
  const id = commander?.id;
  const { seed } = battle;
  useEffect(() => {
    if (id && isChatterOn) loadLines(id, battleSpeech(id, seed, beaten));
  }, [id, isChatterOn, seed, beaten]);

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
      setBubble({ id, text, kind, voice });
      later(() => setBubble((b) => (b?.id === id ? null : b)), ms);
    },
    [commander, later]
  );

  /** One action happened: maybe a new face, maybe a line. */
  const react = useCallback(
    (events: readonly BattleEvent[], after: BattleState, isQuick: boolean) => {
      if (!commander) return;
      actions.current += 1;
      const triggers = triggersFor(events, after, chatter.current.said);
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
      // Fast-forwarded turns stay quiet (a skipped line is said later).
      if (!isChatterOn || isQuick) return;
      // Once a battle, ahead of everything else they could say.
      if (card && grudge.current === "shown" && !after.winner) {
        grudge.current = "said";
        chatter.current = {
          ...chatter.current,
          lastAction: actions.current,
          lastTurn: turnKey(after),
        };
        show(grudgeLine(commander.id, card, after.seed), "line");
        return;
      }
      const { trigger, state } = nextLine(
        chatter.current,
        triggers,
        actions.current,
        turnKey(after)
      );
      chatter.current = state;
      if (trigger) {
        show(lineFor(commander.id, trigger, after.seed, after.round), "line");
      }
    },
    [commander, isChatterOn, later, rival, show]
  );

  /** A line for `trigger` now, past the rate limit (test hooks). */
  const say = useCallback(
    (trigger: Trigger) => {
      if (!commander) return;
      taps.current += 1;
      show(
        lineFor(commander.id, trigger, battle.seed, battle.round, taps.current),
        "line"
      );
    },
    [battle.seed, battle.round, commander, show]
  );

  /** The chip was tapped: who they are, or put it away again. */
  const toggleCard = useCallback(() => {
    if (!commander) return;
    if (bubble?.kind === "card") {
      setBubble(null);
      return;
    }
    taps.current += 1;
    show(
      lineFor(commander.id, "idle", battle.seed, battle.round, taps.current),
      "card"
    );
  }, [battle.seed, battle.round, bubble, commander, show]);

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
