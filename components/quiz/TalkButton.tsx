"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import type { Mic } from "@/lib/quiz/client/mic";
import { MIC_NOTES } from "@/lib/quiz/client/notes";
import { AgainIcon, EarIcon, MicIcon } from "./icons";
import { SLAB } from "./look";
import Wave, { useHeard, type Heard } from "./Wave";

interface TalkButtonProps {
  mic: Mic;
  /** Something is being read out: it isn't their turn yet. */
  isReading: boolean;
  /** They are to read something out, not to answer. */
  isReadAloud: boolean;
  level: () => number | null;
  onPress: () => void;
  onLift: (isCancel?: boolean) => void;
}

function wordsFor(
  mic: Mic,
  heard: Heard,
  isReading: boolean,
  isReadAloud: boolean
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
    title: isReadAloud ? "Your turn to read!" : "Your turn to talk!",
    detail: "Hold this down. Or tap it, and tap again when you’re done.",
  };
}

function Bars() {
  return (
    <span aria-hidden="true" className="flex h-12 items-center gap-1.5">
      {[
        "",
        "[animation-delay:.18s]",
        "[animation-delay:.42s]",
        "[animation-delay:.3s]",
      ].map((delay, i) => (
        <span
          key={i}
          className={`dunno-hear h-full w-2 rounded-full bg-dunno-ink ${delay}`}
        />
      ))}
    </span>
  );
}

/**
 * Hold it and talk, or tap to start and tap to stop. It only passes on what
 * the finger does; lib/quiz/client/mic.ts decides what that means.
 */
export default function TalkButton({
  mic,
  isReading,
  isReadAloud,
  level,
  onPress,
  onLift,
}: TalkButtonProps) {
  const button = useRef<HTMLButtonElement>(null);
  const finger = useRef<number | null>(null);
  const isListening = mic.at === "listening";
  const heard = useHeard(level, isListening);
  const { title, detail } = wordsFor(mic, heard, isReading, isReadAloud);
  const hasWave = isListening && heard !== "unknown";
  /** The last go came to nothing: it looks like another go, not like new. */
  const isAgain = mic.at === "closed" && mic.note !== null;
  const isWaitingForMic = mic.at === "opening" || mic.at === "finishing";
  const isWaiting = isWaitingForMic || (isReading && !isAgain && !isListening);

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
      className={`${SLAB} flex min-h-28 w-full touch-none items-center gap-4 rounded-[2rem] px-5 py-3 sm:min-h-36 sm:gap-5 sm:px-7 sm:py-5 text-left ${
        isListening
          ? "bg-dunno-ear text-dunno-ink"
          : isWaiting
            ? "bg-dunno-soft text-white"
            : isAgain
              ? "border-[5px] border-dunno-ink bg-dunno-page text-dunno-ink"
              : "bg-dunno-ink text-white"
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
      {!hasWave && (
        <span className="flex w-14 shrink-0 justify-center">
          {isListening ? (
            <Bars />
          ) : isAgain ? (
            <AgainIcon className="size-14" />
          ) : isReading && !isWaitingForMic ? (
            <EarIcon className="size-14" />
          ) : (
            <MicIcon className="size-14" />
          )}
        </span>
      )}
      <span
        aria-live="polite"
        className={hasWave ? "w-[57%] shrink-0" : "min-w-0"}
      >
        <span className="block text-2xl leading-tight font-bold sm:text-3xl">
          {title}
        </span>
        <span className="mt-1 block text-base leading-snug sm:text-xl font-semibold opacity-85">
          {detail}
        </span>
      </span>
      {hasWave && <Wave level={level} />}
    </button>
  );
}
