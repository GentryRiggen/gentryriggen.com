"use client";

import { type PointerEvent, useEffect, useRef, useState } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { Room } from "@/lib/tattletale/net/room";
import { nextSeeker } from "@/lib/tattletale/net/room";
import { THINGS, type ToyView } from "@/lib/tattletale/net/toy";
import type { PlayerId } from "@/lib/tattletale/net/types";
import { DISPLAY, MAIN, QUIET, SHADE, TEXT } from "../../ui/style";
import { HATS } from "../hats";
import HatRow from "../HatRow";
import type { Hands } from "./hands";
import { Stage } from "./Stage";

interface ToyRoundProps {
  hands: Hands;
  room: Room;
  me: PlayerId;
  /** Called for every picture, by whoever keeps the time. */
  frames: Set<(view: ToyView) => void>;
  onAgain: () => void;
  onHome: () => void;
  /** The room is on the screen, for this round. */
  onDrawn: () => void;
  /** The maker may let somebody else in between rounds. */
  onNumber?: () => void;
}

/** What is said about a round, which changes far less than it does. */
interface Told {
  phase: ToyView["phase"];
  left: number;
  pokes: number;
  isThing: boolean;
  isFound: boolean;
  hidden: number;
}

const BIG = `text-center leading-none text-[#fbf0d9] ${DISPLAY} ${SHADE}`;
const SMALL = `text-center text-xl leading-snug text-balance text-[#fbf0d9] short:text-lg ${TEXT} ${SHADE}`;

/** The practice round: what one device shows of it. */
export default function ToyRound({
  hands,
  room,
  me,
  frames,
  onAgain,
  onHome,
  onDrawn,
  onNumber,
}: ToyRoundProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [told, setTold] = useState<Told | null>(null);
  const isSeeker = me === room.seeker;
  const round = useRef(room.round);
  const drawn = useRef(onDrawn);
  useEffect(() => {
    round.current = room.round;
    drawn.current = onDrawn;
  }, [room.round, onDrawn]);

  useEffect(() => {
    const stage = new Stage(canvas.current!);
    stage.prepare(THINGS);
    let was = "";
    let begun = 0;
    const onFrame = (view: ToyView) => {
      const isFirst = begun !== round.current;
      if (isFirst) hands.begin(view, me);
      begun = round.current;
      stage.draw(view, me, hands.orbit);
      if (isFirst) drawn.current();
      const mine = view.bodies[me];
      const next: Told = {
        phase: view.phase,
        left: Math.ceil(view.left),
        pokes: view.pokes,
        isThing: mine?.as != null,
        isFound: mine?.isFound ?? false,
        hidden: view.hidden,
      };
      const text = JSON.stringify(next);
      if (text === was) return;
      was = text;
      setTold(next);
    };
    frames.add(onFrame);
    return () => {
      frames.delete(onFrame);
      stage.dispose();
    };
  }, [hands, me, frames]);

  useEffect(() => {
    const key = (isDown: boolean) => (e: KeyboardEvent) => {
      if (e.code === "Space" && isDown && !e.repeat) hands.act();
      else if (!hands.key(e.code, isDown)) return;
      e.preventDefault();
    };
    const [down, up] = [key(true), key(false)];
    const off = () => hands.let();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", off);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", off);
    };
  }, [hands]);

  const thumb = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      hands.down(e.pointerId, e.clientX, e.clientY, window.innerWidth);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) =>
      hands.move(e.pointerId, e.clientX, e.clientY),
    onPointerUp: (e: PointerEvent<HTMLElement>) => hands.up(e.pointerId),
    onPointerCancel: (e: PointerEvent<HTMLElement>) => hands.up(e.pointerId),
  };
  const isShut = isSeeker && (told === null || told.phase === "hide");
  const isOver = room.stage === "over";
  const mayAct =
    !isOver && (isSeeker ? told?.phase === "seek" : told?.phase === "hide");
  return (
    <div
      className="absolute inset-0"
      data-testid="round"
      data-phase={told?.phase}
    >
      <canvas
        ref={canvas}
        // safe-area-ok: the room runs to the edges
        className="absolute inset-0 size-full touch-none"
        onWheel={(e) => hands.zoom(e.deltaY)}
        {...thumb}
      />
      {isShut && (
        <div
          className={`absolute inset-0 flex flex-col items-center justify-center gap-5 bg-[#0b1638] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
        >
          <p className={`text-5xl sm:text-6xl ${BIG}`}>Eyes shut!</p>
          <p
            key={told?.left}
            data-testid="count"
            className={`tattle-say text-[min(40vmin,16rem)] text-[#ffdc98]! ${BIG}`}
          >
            {told?.left ?? ""}
          </p>
          <p className={SMALL}>They are hiding. You look next.</p>
        </div>
      )}
      {!isShut && !isOver && told && (
        <div
          className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-between ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
        >
          <div className="flex flex-col items-center">
            <p className={`text-4xl ${BIG}`} data-testid="clock">
              {told.left}
            </p>
            <p className={`pt-1 ${SMALL}`}>
              {isSeeker
                ? "Poke whatever looks wrong."
                : told.phase === "hide"
                  ? told.isThing
                    ? "Fit in. Keep still."
                    : "Find a good place!"
                  : told.isFound
                    ? "Found! Watch the others."
                    : `${HATS[room.seeker].name} hat is looking…`}
            </p>
          </div>
          {isSeeker && (
            <span
              aria-hidden="true"
              className="absolute top-1/2 left-1/2 size-3 -translate-1/2 rounded-full border-2 border-[#fbf0d9]/85 shadow-[0_0_6px_rgba(8,10,20,.9)]"
            />
          )}
          <div className="flex w-full items-end justify-end gap-6">
            {isSeeker && (
              <p className={SMALL} data-testid="pokes">
                {told.pokes} {told.pokes === 1 ? "poke" : "pokes"} left
              </p>
            )}
            {mayAct && (
              <button
                type="button"
                data-testid="act"
                onClick={() => hands.act()}
                className={`min-h-16! ${MAIN}`}
              >
                {isSeeker ? "Poke" : told.isThing ? "Be you" : "Be a thing"}
              </button>
            )}
          </div>
        </div>
      )}
      {isOver && told && (
        <div
          data-testid="over"
          className={`tattle-in absolute inset-0 flex flex-col items-center justify-between bg-[linear-gradient(to_bottom,rgba(11,22,56,.85),rgba(11,22,56,.25)_45%,rgba(11,22,56,.85))] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
        >
          <h2
            className={`tattle-hang pt-10 text-[clamp(3rem,12vmin,7rem)] short:pt-2 ${BIG}`}
          >
            {told.hidden === 0 ? "Found!" : "Never found!"}
          </h2>
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-end sm:gap-10 short:flex-row">
            <HatRow
              players={room.players}
              me={me}
              seeker={nextSeeker(room.players, room.seeker)}
              missing={room.missing}
            />
            <div className="flex items-center">
              <button
                type="button"
                data-testid="again"
                onClick={onAgain}
                className={`min-h-16! ${MAIN}`}
              >
                Swap
              </button>
              <button
                type="button"
                data-testid="home"
                onClick={onHome}
                className={`min-h-16! ${QUIET}`}
              >
                Go home
              </button>
              {onNumber && (
                <button
                  type="button"
                  data-testid="new-number"
                  onClick={onNumber}
                  className={`min-h-16! ${QUIET}`}
                >
                  New number
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
