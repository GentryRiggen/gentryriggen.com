"use client";

import { useEffect, useRef, useState } from "react";
import { SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { Wish } from "@/lib/quiz/boat/changed";
import type { KidBoat } from "@/lib/quiz/boat/view";
import type { Voice } from "@/lib/quiz/client/speech";
import type { Climber } from "@/lib/quiz/games/ledges/climber";
import type { SkillId } from "@/lib/quiz/types";
import Heading from "../Heading";
import { GoIcon, SpeakerIcon } from "../icons";
import { GoButton, QuietButton } from "../ink/Buttons";
import Drawn from "../ink/Drawn";
import { Floor } from "../ink/Scenery";
import { DISPLAY, EDGES, FLOOR } from "../look";
import { useStray } from "../useStray";
import Boat from "./Boat";
import BoatKey, { keyAloud, KeyStrip } from "./BoatKey";
import { ledgeNews } from "./ledges";
import RoomCard, { roomAloud } from "./RoomCard";
import { roomInfo } from "./rooms";
import { useIsWide } from "./useIsWide";
import { aloud, boatSays, mastSays, todayHere, type Line } from "./words";

interface BoatScreenProps {
  boat: KidBoat;
  /** What this iPad knows of their climbing. */
  climber: Climber;
  voice: Voice;
  /** The way into a round. Left out when there is none to start. */
  action?: { words: string; isBusy: boolean; onPress: () => void };
  /** Why it didn't start. */
  problem: string | null;
  /** Asks something of a room. What he says to it. */
  onWish: (wish: Wish, id: SkillId) => Promise<string>;
  onBack: () => void;
}

type Open = SkillId | "key" | null;

/** All that a child has taught Dunno, a room for each kind of thing. */
export default function BoatScreen({
  boat,
  climber,
  voice,
  action,
  problem,
  onWish,
  onBack,
}: BoatScreenProps) {
  const isWide = useIsWide();
  const isStray = useStray();
  const [today] = useState(() => todayHere());
  const [open, setOpen] = useState<Open>(null);
  const [isAtMast, setIsAtMast] = useState(false);
  const [reply, setReply] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const { best } = climber;

  const line: Line = problem
    ? { words: problem }
    : isAtMast
      ? mastSays(best)
      : boatSays(boat, today);
  const all =
    open === null
      ? aloud(line)
      : open === "key"
        ? keyAloud(boat)
        : (reply ??
          roomAloud(
            roomInfo(open),
            boat.rooms[open],
            today,
            ledgeNews(climber, open)
          ));
  const openNow = useRef(open);
  useEffect(() => {
    openNow.current = open;
  }, [open]);
  useEffect(() => {
    void voice.say(all);
    return () => voice.hush();
  }, [voice, all]);
  const hear = () => void voice.say(all);

  /** The same thing pressed twice is said twice. */
  const show = (what: Open, isMast = false) => {
    if (isStray()) return;
    if (open === what && isAtMast === isMast) return hear();
    setOpen(what);
    setIsAtMast(isMast);
    setReply(null);
  };
  // Left as it was found: what was open says nothing twice.
  const close = () => {
    setOpen(null);
    setReply(null);
  };

  async function ask(wish: Wish, id: SkillId) {
    if (isStray()) return;
    voice.hush();
    setIsAsking(true);
    const said = await onWish(wish, id);
    setIsAsking(false);
    // They may have gone back, and are looking at something else by now.
    if (openNow.current === id) setReply(said);
  }

  return (
    <div className="relative h-full">
      <div
        aria-hidden={open !== null}
        className={`relative isolate flex h-full flex-col overflow-y-auto ${FLOOR} ${SAFE_TOP}`}
      >
        <div
          className={`z-10 flex items-center gap-4 self-stretch ${EDGES} ${isWide ? "absolute" : ""}`}
        >
          <QuietButton
            onClick={() => {
              if (!isStray()) onBack();
            }}
            aria-label="Back"
            className="size-16 shrink-0 px-0!"
          >
            <GoIcon className="size-8 -scale-x-100" />
          </QuietButton>
          <Heading
            className={`${DISPLAY} text-3xl leading-tight font-extrabold sm:text-[2.6rem]`}
          >
            My boat
          </Heading>
          {!isWide && (
            <QuietButton
              onClick={() => show("key")}
              aria-label="What do the rooms mean?"
              className="ml-auto size-16 shrink-0 px-0! text-3xl! font-extrabold!"
            >
              ?
            </QuietButton>
          )}
        </div>
        <div
          className={`relative mx-auto mt-auto w-full shrink-0 ${
            isWide
              ? "-mb-[3%] max-w-[calc((100vh-var(--band))*1.86)]"
              : "-mb-[4%] max-w-[max(27rem,calc((100vh-var(--band)-10rem)*0.63))] px-1 pt-4 dunno-short:max-w-[44rem]"
          }`}
        >
          <Bubble
            line={line}
            isAlert={problem !== null}
            className={
              isWide
                ? "absolute right-[26%] bottom-[83%] max-w-[46%]"
                : "relative z-10 -mb-[13%] mr-[26%] ml-auto w-fit max-w-[73%]"
            }
          />
          <Boat
            boat={boat}
            isWide={isWide}
            best={best}
            pose={isAtMast ? "up" : "point"}
            onRoom={show}
            onMast={() => show(null, true)}
            className="w-full"
          />
        </div>
        <Floor className={`mt-0! pt-4 ${EDGES}`}>
          <div className="flex items-stretch justify-center gap-3 pb-1 sm:gap-5">
            {isWide && <KeyStrip onOpen={() => show("key")} />}
            <QuietButton
              onClick={hear}
              aria-label="Hear it again"
              className="w-18 shrink-0 sm:w-22"
            >
              <SpeakerIcon className="size-9" />
            </QuietButton>
            {action && (
              <GoButton
                disabled={action.isBusy}
                onClick={() => {
                  if (!isStray()) action.onPress();
                }}
                className="flex-1 px-4! text-2xl! whitespace-nowrap sm:max-w-md sm:text-3xl!"
              >
                {action.isBusy ? "One moment…" : action.words}
                {!action.isBusy && (
                  <GoIcon className="size-9 shrink-0 sm:size-10" />
                )}
              </GoButton>
            )}
          </div>
        </Floor>
      </div>
      {open === "key" && <BoatKey boat={boat} onHear={hear} onClose={close} />}
      {open !== null && open !== "key" && (
        <RoomCard
          info={roomInfo(open)}
          room={boat.rooms[open]}
          today={today}
          news={ledgeNews(climber, open)}
          reply={reply}
          isBusy={isAsking}
          onWish={(wish) => void ask(wish, open)}
          onHear={hear}
          onClose={close}
        />
      )}
    </div>
  );
}

/** He says it from the top deck. */
function Bubble({
  line: { first, words },
  isAlert,
  className,
}: {
  line: Line;
  isAlert: boolean;
  className: string;
}) {
  return (
    <p
      role={isAlert ? "alert" : undefined}
      className={`${DISPLAY} isolate px-5 py-3 text-xl leading-[1.15] font-extrabold text-dunno-on sm:px-7 sm:py-4 sm:text-[1.7rem] ${className}`}
    >
      <Drawn
        fill="fill-dunno-body"
        corner={26}
        tail={{ side: "bottom", at: 0.82, width: 30, reach: 26, lean: 16 }}
      />
      {first && (
        <span className="mb-1 block text-[0.76em] font-bold">{first}</span>
      )}
      {words}
    </p>
  );
}
