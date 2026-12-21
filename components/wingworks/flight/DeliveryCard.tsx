"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import type { Job } from "@/lib/wingworks/jobs/jobs";
import { useSounds } from "../audio/SoundProvider";
import { CARGO_LOOK } from "../board/names";
import Icon, { type IconName } from "../look/icons";
import { GLASS, GLASS_BUTTON } from "../look/palette";
import TwistPicture from "./twists";

/** The gap between one star filling and the next, ms. */
export const STAR_EVERY = 420;
/** The first star waits for the card to settle in, ms. */
const FIRST_STAR = 380;

interface DeliveryCardProps {
  job: Job;
  /** How the delivery ended. */
  result: "delivered" | "broken" | "lost";
  /** Which twists held (only a delivered run earns them). */
  held: readonly [boolean, boolean];
  reducedMotion: boolean;
  onBoard?: () => void;
  onFlyAgain: () => void;
  onHangar: () => void;
}

const PRIMARY =
  "flex h-14 items-center whitespace-nowrap justify-center gap-2.5 rounded-2xl bg-[#ff7a3d] px-6 text-lg font-semibold tracking-tight text-white shadow-[0_10px_28px_rgba(255,122,61,0.42)] transition hover:bg-[#ff8a52] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500";
const SECONDARY = `${GLASS_BUTTON} flex h-14 items-center justify-center gap-2 whitespace-nowrap rounded-2xl px-4 text-lg font-semibold tracking-tight text-slate-700`;

function look(
  job: Job,
  result: DeliveryCardProps["result"]
): { icon: IconName; title: string; tint: string } {
  if (result === "broken")
    return {
      icon: "cargo-glass-cracked",
      title: "Glass broke",
      tint: "bg-[#ef4f43]",
    };
  if (result === "lost")
    return { icon: "cargo", title: "Cargo lost", tint: "bg-[#ff9a3d]" };
  return {
    icon: CARGO_LOOK[job.cargo].icon,
    title: "Delivered",
    tint: "bg-[#3fbf6a]",
  };
}

/**
 * A delivery's end: what happened, then its three stars filling one at a
 * time with a note each (the delivery, then each twist that held, each over
 * its picture), and Board, Fly again or Hangar.
 */
export default function DeliveryCard({
  job,
  result,
  held,
  reducedMotion,
  onBoard,
  onFlyAgain,
  onHangar,
}: DeliveryCardProps) {
  const sounds = useSounds();
  const l = look(job, result);
  const delivered = result === "delivered";
  /** Each star slot: earned or not. */
  const earned = [delivered, delivered && held[0], delivered && held[1]];
  const stars = earned.filter(Boolean).length;
  /** How many of the earned stars have filled so far. */
  const [lit, setLit] = useState(reducedMotion ? stars : 0);
  useEffect(() => {
    if (stars === 0) return undefined;
    if (reducedMotion) {
      sounds.star(stars);
      return undefined;
    }
    const ids: number[] = [];
    for (let n = 1; n <= stars; n++) {
      ids.push(
        window.setTimeout(
          () => {
            setLit(n);
            sounds.star(n);
          },
          FIRST_STAR + (n - 1) * STAR_EVERY
        )
      );
    }
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [stars, reducedMotion, sounds]);

  const fly = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    fly.current?.focus({ preventScroll: true });
  }, []);

  /** Keys stay on the card: Escape is Hangar, Tab goes round its buttons. */
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.key === "Escape") {
      e.preventDefault();
      onHangar();
    } else if (e.key === "Tab") {
      e.preventDefault();
      const buttons = Array.from(
        e.currentTarget.querySelectorAll<HTMLButtonElement>("button")
      );
      if (buttons.length === 0) return;
      const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
      const next =
        at < 0
          ? 0
          : (at + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
      buttons[next].focus({ preventScroll: true });
    }
  };

  // The n-th earned slot fills with the n-th note.
  let order = 0;
  const slots = earned.map((e) => (e ? ++order : 0));
  const pictures = [
    <Icon
      key="cargo"
      name={CARGO_LOOK[job.cargo].icon}
      className="size-6"
      weight={1.8}
    />,
    <TwistPicture key="t0" twist={job.twists[0]} className="size-6" />,
    <TwistPicture key="t1" twist={job.twists[1]} className="size-6" />,
  ];

  return (
    <div
      data-testid="flight-end"
      data-ending={result}
      // Focusable itself, so a tap on the dim keeps the keys on the card.
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className={`absolute inset-0 z-30 bg-slate-900/10 outline-none ${SAFE_INSETS}`}
    >
      <div className="flex h-full items-end justify-center pb-[6vh]">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delivery-title"
          data-testid="delivery-card"
          className={`${GLASS} ww-card-in mx-4 flex max-h-full w-[min(92vw,30rem)] flex-col items-center gap-4 overflow-y-auto rounded-[28px] px-5 pt-6 pb-5 sm:gap-5 sm:px-6`}
        >
          <span
            className={`grid size-16 shrink-0 place-items-center rounded-full text-white shadow-[0_8px_20px_rgba(20,40,70,0.18)] ${l.tint}`}
          >
            <Icon name={l.icon} className="size-9" weight={1.9} />
          </span>
          <h2
            id="delivery-title"
            className="text-2xl font-semibold tracking-tight text-slate-800"
          >
            {l.title}
          </h2>
          <ul
            data-testid="delivery-stars"
            data-stars={stars}
            aria-label={`${stars} of 3 stars`}
            className="flex items-end gap-3 sm:gap-4"
          >
            {slots.map((n, i) => {
              const on = n > 0 && n <= lit;
              return (
                <li
                  key={i}
                  data-testid="delivery-star"
                  data-filled={on || undefined}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span
                    className={`grid size-14 place-items-center rounded-2xl ${
                      on ? "bg-amber-400/15" : "bg-slate-900/[0.04]"
                    }`}
                  >
                    <Icon
                      key={on ? "on" : "off"}
                      name={on ? "star" : "star-outline"}
                      className={`size-10 ${
                        on
                          ? `text-amber-400 drop-shadow-[0_2px_6px_rgba(245,158,11,0.45)] ${
                              reducedMotion ? "" : "ww-pop"
                            }`
                          : "text-slate-300"
                      }`}
                      weight={1.6}
                    />
                  </span>
                  <span
                    className={
                      n > 0 ? "text-slate-600" : "text-slate-400 opacity-70"
                    }
                  >
                    {pictures[i]}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:justify-center">
            <button
              ref={fly}
              type="button"
              onClick={onFlyAgain}
              className={`${PRIMARY} col-span-2 sm:order-2 sm:min-w-36`}
            >
              <Icon name="again" className="size-6" weight={2.2} />
              Fly again
            </button>
            {onBoard && (
              <button
                type="button"
                onClick={onBoard}
                className={`${SECONDARY} sm:order-1`}
              >
                <Icon name="board" className="size-5" weight={2} />
                Board
              </button>
            )}
            <button
              type="button"
              onClick={onHangar}
              className={`${SECONDARY} sm:order-3 ${onBoard ? "" : "col-span-2"}`}
            >
              <Icon name="back" className="size-5" weight={2.2} />
              Hangar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
