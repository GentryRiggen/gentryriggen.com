"use client";

import { useEffect, useRef, useState } from "react";
import { KEYS, typed } from "@/lib/tattletale/net/number";
import type { Room } from "@/lib/tattletale/net/room";
import type { Now, Trouble } from "@/lib/tattletale/net/together";
import type { PlayerId } from "@/lib/tattletale/net/types";
import {
  DISPLAY,
  FOCUS,
  GLOW,
  MAIN as GOLD,
  QUIET as WORDS_ONLY,
  SHADE,
  TEXT,
} from "../ui/style";
import Hat, { HATS } from "./hats";
import HatRow from "./HatRow";
import HungNumber, { isWhole } from "./HungNumber";
import Wire from "./Wire";
import { say, wordsFor } from "./words";

/** The smallest who play this are six: nothing to press is under 64 px. */
const MAIN = `min-h-16! ${GOLD}`;
const QUIET = `min-h-16! ${WORDS_ONLY}`;

const PRESS =
  "cursor-pointer touch-manipulation transition-[scale,opacity,translate] duration-150 active:scale-92 motion-reduce:transition-none";
const SAY = `text-center text-xl leading-snug text-balance text-[#fbf0d9] sm:text-2xl short:text-lg ${TEXT} ${SHADE}`;
const PAGE = "absolute inset-0 flex flex-col items-center";
/** Room for the way out at the top, and the home bar at the bottom. */
const PAD =
  "pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]";

interface FrontProps {
  trouble: Trouble | null;
  onMake: () => void;
  onJoin: () => void;
}

/** Two hats on a wire: red makes a game, blue joins one. */
export function Front({ trouble, onMake, onJoin }: FrontProps) {
  const choice = (player: PlayerId, words: string, onClick: () => void) => (
    <button
      type="button"
      data-testid={player === 0 ? "make" : "join"}
      onClick={onClick}
      className={`tattle-hang group flex flex-col items-center ${PRESS} ${FOCUS}`}
    >
      <span className="h-5 w-px bg-[#070c1f] shadow-[1px_0_0_rgba(255,220,152,.35)] short:h-2" />
      <Hat
        player={player}
        className={`w-[min(34vw,26vh,13rem)] transition-transform group-hover:rotate-3 motion-reduce:transition-none ${GLOW}`}
      />
      <span
        className={`pt-3 text-3xl leading-none text-[#fbf0d9] sm:text-4xl short:pt-1.5 short:text-2xl ${DISPLAY} ${SHADE}`}
      >
        {words}
      </span>
    </button>
  );
  return (
    <div className={`${PAGE} ${PAD}`}>
      <h1
        className={`pt-10 text-center text-[clamp(2.75rem,9vmin,5rem)] leading-none text-[#fbf0d9] short:pt-0 short:text-4xl ${DISPLAY} ${SHADE}`}
      >
        Play together
      </h1>
      <p
        role="status"
        className={`min-h-14 pt-3 short:min-h-9 short:pt-1 ${SAY}`}
      >
        {trouble ? wordsFor(trouble) : say("net-front")}
      </p>
      <div className="w-full max-w-3xl">
        <Wire>
          <div className="grid grid-cols-2 items-start pt-5">
            {choice(0, "Make a game", onMake)}
            {choice(1, "Find a game", onJoin)}
          </div>
        </Wire>
      </div>
    </div>
  );
}

interface MakingProps {
  /** "" until it is up: nobody may type one that isn't there yet. */
  number: string;
  isUp: boolean;
  /** The one before ran out. */
  isNew: boolean;
  note: Now["note"];
  room: Room;
  onSeeker: (player: PlayerId) => void;
  onStart: () => void;
}

/** The number for the others to type, and the others as they come. */
export function Making({
  number,
  isUp,
  isNew,
  note,
  room,
  onSeeker,
  onStart,
}: MakingProps) {
  const isReady = room.players.length > 1;
  const words = note
    ? wordsFor(note)
    : isReady
      ? say("net-came")
      : !isUp
        ? say("net-making")
        : say(isNew ? "net-new" : "net-number");
  return (
    <div className={`${PAGE} justify-between ${PAD}`}>
      <div className="flex w-full max-w-4xl flex-col items-center pt-14 short:max-w-2xl short:pt-3">
        <HungNumber number={number} isLooking={!isUp} />
        <p
          role="status"
          data-testid="making-words"
          className={`pt-1 short:pt-0 ${SAY}`}
        >
          {words}
        </p>
      </div>
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-end sm:gap-12 short:flex-row short:gap-8">
        <HatRow
          players={room.players}
          me={0}
          seeker={room.seeker}
          missing={room.missing}
          hasRoom={room.players.length < 4}
          onSeeker={onSeeker}
        />
        {isReady && (
          <button
            type="button"
            data-testid="start"
            onClick={onStart}
            className={`tattle-land ${MAIN}`}
          >
            Start
          </button>
        )}
      </div>
    </div>
  );
}

interface JoiningProps {
  isLooking: boolean;
  trouble: Trouble | null;
  onFind: (number: string) => void;
}

/** Nine numbers to type with, as big as a small finger needs. */
export function Joining({ isLooking, trouble, onFind }: JoiningProps) {
  const [number, setNumber] = useState("");
  const press = (key: string) => {
    if (isLooking) return;
    // After one that came to nothing, the next key begins again.
    const next = typed(isWhole(number) ? "" : number, key);
    setNumber(next);
    if (next !== number && isWhole(next)) onFind(next);
  };
  const back = () => {
    if (!isLooking) setNumber(number.slice(0, -1));
  };
  // And with real keys, where there are some.
  const keys = useRef({ press, back });
  useEffect(() => {
    keys.current = { press, back };
  });
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (/^[1-9]$/.test(e.key)) keys.current.press(e.key);
      else if (e.key === "Backspace") keys.current.back();
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, []);
  return (
    <div
      className={`${PAGE} justify-between gap-2 ${PAD} short:flex-row short:items-stretch short:gap-6`}
    >
      <div className="flex w-full max-w-2xl flex-col items-center pt-14 short:flex-1 short:pt-10">
        <HungNumber number={number} isLooking={isLooking} isTyped />
        <p
          role="status"
          data-testid="join-words"
          className={`min-h-16 pt-3 short:pt-1 ${SAY}`}
        >
          {isLooking
            ? say("net-looking")
            : trouble && isWhole(number)
              ? wordsFor(trouble)
              : say("net-type")}
        </p>
      </div>
      <div
        role="group"
        aria-label="Numbers"
        className={`grid w-full max-w-md grid-cols-3 pb-2 transition-opacity duration-300 short:max-w-[19rem] short:flex-none short:pb-0 ${isLooking ? "pointer-events-none opacity-30" : ""}`}
      >
        {KEYS.map((k) => (
          <button
            key={k}
            type="button"
            data-testid={`key-${k}`}
            onPointerDown={(e) => {
              // At once: a child's tap is long, and slides.
              e.currentTarget.releasePointerCapture?.(e.pointerId);
              press(k);
            }}
            onClick={(e) => {
              // A key pressed without a pointer (a switch, a keyboard).
              if (e.detail === 0) press(k);
            }}
            className={`relative flex h-[min(13.5vh,8rem)] items-center justify-center text-[min(10.5vh,6rem)] leading-none text-[#fbf0d9] [font-variant-numeric:lining-nums] before:absolute before:inset-0 before:m-auto before:size-[min(13vh,7.5rem)] before:rounded-full before:bg-[radial-gradient(closest-side,rgba(255,196,105,.75),rgba(255,180,80,.2)_60%,transparent)] before:opacity-0 before:transition-opacity before:duration-300 active:text-white active:before:opacity-100 active:before:duration-0 short:h-[27vh] short:text-[20vh] ${DISPLAY} ${SHADE} ${PRESS} ${FOCUS}`}
          >
            <span className="relative">{k}</span>
          </button>
        ))}
        <button
          type="button"
          data-testid="key-back"
          onClick={back}
          disabled={number === "" || isLooking}
          aria-label="Take the last one back"
          className={`col-start-2 mx-auto flex h-16 w-20 items-center justify-center text-[#fbf0d9] transition-opacity disabled:opacity-0 short:absolute short:bottom-3 short:left-1/4 ${GLOW} ${PRESS} ${FOCUS}`}
        >
          <svg
            viewBox="0 0 32 24"
            aria-hidden="true"
            className="w-9 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
          >
            <path d="M10.500 3H27a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H10.500L2.500 12ZM15 8.500l7 7M22 8.500l-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}

interface LobbyProps {
  room: Room;
  me: PlayerId;
  /** Only the maker starts, and hangs up another number. */
  onStart?: () => void;
  onNumber?: () => void;
  note: Now["note"];
  onSeeker?: (player: PlayerId) => void;
  /** Who went home just now. */
  left: PlayerId | null;
}

/** In, and not begun. */
export function Lobby({
  room,
  me,
  onStart,
  onNumber,
  onSeeker,
  left,
  note,
}: LobbyProps) {
  const isAlone = room.players.length < 2;
  return (
    <div className={`${PAGE} justify-between ${PAD}`}>
      <div className="pt-[14vh] short:pt-4">
        <h1
          data-testid="lobby-words"
          className={`tattle-hang text-center text-[clamp(2.75rem,10vmin,5.5rem)] leading-none text-[#fbf0d9] ${DISPLAY} ${SHADE}`}
        >
          {left !== null
            ? `${HATS[left].name} went home`
            : onStart
              ? "Who looks?"
              : "You're in!"}
        </h1>
        {(note || !onStart) && (
          <p className={`pt-4 short:pt-2 ${SAY}`}>
            {note ? wordsFor(note) : "Red hat starts the game."}
          </p>
        )}
      </div>
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-end sm:gap-12 short:flex-row">
        <HatRow
          players={room.players}
          me={me}
          seeker={room.seeker}
          missing={room.missing}
          onSeeker={onSeeker}
        />
        {onStart && (
          <div className="flex items-center">
            {!isAlone && (
              <button
                type="button"
                data-testid="start"
                onClick={onStart}
                className={MAIN}
              >
                Start
              </button>
            )}
            <button
              type="button"
              data-testid="new-number"
              onClick={onNumber}
              className={isAlone ? MAIN : QUIET}
            >
              New number
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface WaitingProps {
  missing: readonly PlayerId[];
  /** It is our own way that is lost. */
  isUs: boolean;
  /** Left out when it isn't ours to say: only the maker goes on without one. */
  onStop?: () => void;
}

/** Everything stands still until they are back. */
export function Waiting({ missing, isUs, onStop }: WaitingProps) {
  const who = isUs ? "" : missing.map((p) => HATS[p].name).join(" and ");
  return (
    <div
      role="status"
      data-testid="waiting"
      className={`tattle-in ${PAGE} justify-center gap-4 bg-[#0b1638]/90 ${PAD}`}
    >
      <div className="flex gap-3">
        {missing.map((p) => (
          <Hat key={p} player={p} className={`tattle-look w-24 ${GLOW}`} />
        ))}
      </div>
      <h2
        className={`text-center text-4xl leading-tight text-balance text-[#fbf0d9] ${DISPLAY} ${SHADE}`}
      >
        {isUs ? say("net-back") : `Waiting for ${who}`}
      </h2>
      {onStop && (
        <button
          type="button"
          data-testid="stop-waiting"
          onClick={onStop}
          className={QUIET}
        >
          Stop waiting
        </button>
      )}
    </div>
  );
}

/** Nobody is given up on sooner than this. */
const PATIENT_MS = 6000;

interface LoadingProps {
  players: readonly PlayerId[];
  /** As in `Waiting`, once it has been a while. */
  onStop?: () => void;
}

/** Nothing runs until everybody has the room in front of them. */
export function Loading({ players, onStop }: LoadingProps) {
  const [isLong, setIsLong] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsLong(true), PATIENT_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div
      role="status"
      data-testid="loading"
      // Only if it takes a while: most of the time it is there at once.
      className={`tattle-in [animation-delay:.6s] ${PAGE} justify-center gap-4 bg-[#0b1638] ${PAD}`}
    >
      <div className="flex gap-3">
        {players.map((p) => (
          <Hat key={p} player={p} className={`tattle-look w-24 ${GLOW}`} />
        ))}
      </div>
      <p className={SAY}>{say("net-loading")}</p>
      {onStop && isLong && (
        <button
          type="button"
          data-testid="stop-waiting"
          onClick={onStop}
          className={QUIET}
        >
          Stop waiting
        </button>
      )}
    </div>
  );
}
