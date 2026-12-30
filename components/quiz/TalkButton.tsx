"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import type { Mic } from "@/lib/quiz/client/mic";
import { MIC_NOTES } from "@/lib/quiz/client/notes";
import { AgainIcon, EarIcon, MicIcon } from "./icons";
import Drawn from "./ink/Drawn";
import type { Tail } from "./ink/inkPath";
import { DISPLAY, READING } from "./look";
import Wave, { useHeard, type Heard } from "./Wave";

interface TalkButtonProps {
  mic: Mic;
  /** Something is being read out: it isn't their turn yet. */
  isReading: boolean;
  /** They are to read something out, not to answer. */
  isReadAloud: boolean;
  /** They are to put him right. */
  isTeaching?: boolean;
  level: () => number | null;
  /** There is little room for it, even where there are two sides. */
  isLow?: boolean;
  onPress: () => void;
  onLift: (isCancel?: boolean) => void;
}

function wordsFor(
  mic: Mic,
  heard: Heard,
  isReading: boolean,
  isReadAloud: boolean,
  isTeaching: boolean
): { title: string; detail: string } {
  switch (mic.at) {
    case "warming":
      if (!mic.isRetry) break;
      return { title: "Getting ready…", detail: "Just a moment." };
    case "opening":
      return mic.isSlow
        ? {
            title: "Nearly there…",
            detail: "If the iPad asks about the microphone, tap Allow.",
          }
        : { title: "Getting ready…", detail: "Hang on to that thought." };
    case "listening":
      if (heard === "quiet") {
        return {
          title: "I can’t hear you yet",
          detail: "Come closer, and talk a bit louder.",
        };
      }
      return {
        title: heard === "voice" ? "I can hear you!" : "I’m listening!",
        detail: mic.isHeld
          ? "Let go when you’re done."
          : "Tap here when you’re done.",
      };
    case "finishing":
      return { title: "Got it!", detail: "One moment." };
    case "closed":
      if (mic.note) return { title: "Try again", detail: MIC_NOTES[mic.note] };
  }
  if (isReading) {
    return {
      title: "Listen first",
      detail: "Then it’s your turn.",
    };
  }
  return {
    title: isTeaching
      ? "Teach me!"
      : isReadAloud
        ? "Read it to me!"
        : "Your turn!",
    detail: isReadAloud
      ? "Hold this down while you read."
      : "Hold this down and tell me.",
  };
}

const ICON = "size-10 sm:size-16 dunno-low:dunno-wide:size-12";

function Bars() {
  return (
    <span aria-hidden="true" className="flex h-10 items-center gap-1.5 sm:h-14">
      {[
        "",
        "[animation-delay:.18s]",
        "[animation-delay:.42s]",
        "[animation-delay:.3s]",
      ].map((delay, i) => (
        <span
          key={i}
          className={`dunno-hear h-full w-2 rounded-full bg-dunno-ink sm:w-2.5 ${delay}`}
        />
      ))}
    </span>
  );
}

/** Theirs points at them, down in front of the iPad. */
const TAIL: Tail = {
  side: "bottom",
  at: 0.78,
  width: 46,
  reach: 26,
  lean: 26,
  bend: -1,
};

/**
 * Hold it and talk, or tap to start and tap to stop. It only passes on what
 * the finger does; lib/quiz/client/mic.ts decides what that means.
 */
export default function TalkButton({
  mic,
  isReading,
  isReadAloud,
  isTeaching = false,
  level,
  isLow = false,
  onPress,
  onLift,
}: TalkButtonProps) {
  const button = useRef<HTMLButtonElement>(null);
  const finger = useRef<number | null>(null);
  const isListening = mic.at === "listening";
  const heard = useHeard(level, isListening);
  const { title, detail } = wordsFor(
    mic,
    heard,
    isReading,
    isReadAloud,
    isTeaching
  );
  const hasWave = isListening && heard !== "unknown";
  /** The last go came to nothing: it looks like another go, not like new. */
  const isAgain = mic.at === "closed" && mic.note !== null;
  const isWaitingForMic = mic.at === "opening" || mic.at === "finishing";
  /** Pink is their voice: not while it is still his turn. */
  const isOpen = isListening || isWaitingForMic || (!isReading && !isAgain);
  const isReady = isOpen && !isListening && !isWaitingForMic;

  useEffect(() => {
    // Stops iOS selecting text, showing its menu or scrolling. React listens
    // passively, so it has to be done by hand.
    const element = button.current;
    const stop = (event: Event) => event.preventDefault();
    element?.addEventListener("touchstart", stop, { passive: false });
    return () => element?.removeEventListener("touchstart", stop);
  }, []);

  const lift = (isCancel: boolean) => (event: PointerEvent) => {
    if (event.pointerId !== finger.current) return;
    finger.current = null;
    onLift(isCancel);
  };

  return (
    <button
      ref={button}
      type="button"
      data-mic={mic.at}
      className={`group relative isolate flex size-full touch-none items-center gap-4 px-5 text-left text-dunno-ink outline-none sm:gap-7 sm:px-9 dunno-wide:mt-auto ${
        isLow
          ? "dunno-wide:max-h-52 dunno-wide:gap-5 dunno-wide:px-6"
          : "dunno-wide:max-h-[25rem] dunno-wide:flex-col dunno-wide:justify-center dunno-wide:gap-5 dunno-wide:text-center dunno-low:dunno-wide:gap-3"
      }`}
      onPointerDown={(event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        // A second finger is ignored. A new first one isn't: iOS never told
        // us that the old one had left.
        if (finger.current !== null && !event.isPrimary) return;
        finger.current = event.pointerId;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Already gone. Its lift still arrives here.
        }
        onPress();
      }}
      onPointerUp={lift(false)}
      onPointerCancel={lift(true)}
      onLostPointerCapture={lift(true)}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key !== " " && event.key !== "Enter") return;
        event.preventDefault();
        if (!event.repeat) onPress();
      }}
      onKeyUp={(event) => {
        if (event.key === " " || event.key === "Enter") onLift(false);
      }}
      onClick={(event) => {
        // VoiceOver's double tap: a click with no finger before it.
        if (event.detail !== 0) return;
        onPress();
        onLift(true);
      }}
    >
      <Drawn
        fill={isOpen ? "fill-dunno-ear" : "fill-dunno-paper"}
        line={isOpen || isAgain ? "whole" : "dotted"}
        pen={5}
        corner={34}
        tail={TAIL}
      />
      {!hasWave && (
        <span className="relative isolate flex size-20 shrink-0 items-center justify-center sm:size-28 dunno-low:dunno-wide:size-24 dunno-short:size-20!">
          {isReady && (
            <span className="dunno-ring absolute inset-0 rounded-full border-4 border-dunno-ink" />
          )}
          <Drawn
            fill="fill-dunno-page"
            line={isOpen || isAgain ? "whole" : "dotted"}
            corner={99}
          />
          {isListening ? (
            <Bars />
          ) : isAgain ? (
            <AgainIcon className={ICON} />
          ) : isReading && !isWaitingForMic ? (
            <EarIcon className={ICON} />
          ) : (
            <MicIcon className={ICON} />
          )}
        </span>
      )}
      {hasWave && (
        <Wave
          level={level}
          className={`h-14 w-[30%] shrink-0 sm:h-28 ${isLow ? "" : "dunno-wide:h-32 dunno-wide:w-[82%] dunno-low:dunno-wide:h-24"}`}
        />
      )}
      <span
        aria-live="polite"
        className={`min-w-0 ${isOpen || isAgain ? "" : "text-dunno-line"}`}
      >
        <span
          className={`${DISPLAY} block leading-tight font-extrabold sm:text-[2.6rem] ${isLow ? "dunno-wide:text-[1.8rem]" : ""} ${
            hasWave ? "text-[1.45rem]" : "text-[1.65rem]"
          }`}
        >
          {title}
        </span>
        <span
          className={`${READING} mt-1 block text-base leading-snug sm:text-[1.4rem] ${isLow ? "dunno-wide:text-[1.15rem]" : ""}`}
        >
          {detail}
        </span>
      </span>
    </button>
  );
}
