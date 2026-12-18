"use client";

import { useEffect, useRef } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import {
  type CommanderId,
  commanderById,
} from "@/lib/hardpoint/commander/commanders";
import type { PilotBody } from "@/lib/hardpoint/costar/costars";
import { TROPHIES } from "@/lib/hardpoint/walker/trophies";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { hangarPilotArt, stageArt } from "../art/art";
import Picture from "../art/Picture";
import { groundArt } from "../ground/grounds";

/** Who the Hangar shows: your Walker, or you. */
export type HangarSubject = "walker" | "you";

/** The part of the screen no panel covers, in CSS pixels from each edge. */
export interface HangarInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface HangarStageProps {
  faction: FactionId;
  stage: WalkerStageId;
  /** The commander whose part your Walker wears: a card beside it. */
  trophy: CommanderId | null;
  /** Who you fly as: her picture or his. */
  pilot: PilotBody;
  subject: HangarSubject;
  /** The part of the screen the header and panel cover. */
  insets: HangarInsets;
  /** What a screen reader calls the picture. */
  label: string;
}

/** Light drifting in the air, where it starts and how long it takes. */
const MOTES = [
  "left-[12%] top-[70%] [--mote-d:-2s] [--mote-s:13s]",
  "left-[28%] top-[82%] [--mote-d:-7s] [--mote-s:17s]",
  "left-[46%] top-[64%] [--mote-d:-4s] [--mote-s:15s]",
  "left-[61%] top-[88%] [--mote-d:-11s] [--mote-s:19s]",
  "left-[74%] top-[72%] [--mote-d:-1s] [--mote-s:14s]",
  "left-[86%] top-[80%] [--mote-d:-9s] [--mote-s:16s]",
  "left-[38%] top-[92%] [--mote-d:-13s] [--mote-s:18s]",
  "left-[8%] top-[90%] [--mote-d:-5s] [--mote-s:20s]",
] as const;

/**
 * Your Walker and you, painted (0.72.0, in place of the live 3D of
 * 0.42.0): your faction's ground, your Walker at its stage cut out over
 * it, light drifting in the air, and the layers sliding a little as the
 * pointer moves. Showing you, the Walker steps back and you stand in
 * front. A trophy you wear is a painted card beside it, not on it.
 */
export default function HangarStage({
  faction,
  stage,
  trophy,
  pilot,
  subject,
  insets,
  label,
}: HangarStageProps) {
  const isStill = usePrefersReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const isYou = subject === "you";

  // The free part of the screen, for the layers to stand in.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    for (const side of ["top", "right", "bottom", "left"] as const)
      el.style.setProperty(`--hg-${side}`, `${Math.round(insets[side])}px`);
  }, [insets]);

  // The layers follow the pointer, each by its depth.
  useEffect(() => {
    const el = root.current;
    if (!el || isStill) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const move = (event: PointerEvent) => {
      const r = el.getBoundingClientRect();
      x = ((event.clientX - r.left) / r.width) * 2 - 1;
      y = ((event.clientY - r.top) / r.height) * 2 - 1;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        el.style.setProperty("--hg-px", x.toFixed(3));
        el.style.setProperty("--hg-py", y.toFixed(3));
      });
    };
    el.addEventListener("pointermove", move);
    return () => {
      el.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
    };
  }, [isStill]);

  const sway = isStill ? "" : "hp-hangar-sway";
  return (
    <div
      ref={root}
      role="img"
      aria-label={label}
      data-testid="hp-hangar-stage"
      data-state="painted"
      data-subject={subject}
      className="absolute inset-0 overflow-hidden bg-[#0b1118] select-none"
    >
      {/* The ground: furthest back, moves least. */}
      <picture>
        <source
          media="(orientation: landscape)"
          srcSet={groundArt(faction, true)}
        />
        <img
          src={groundArt(faction, false)}
          alt=""
          draggable={false}
          decoding="async"
          className="pointer-events-none absolute inset-[-3%] h-[106%] w-[106%] max-w-none object-cover transition-transform duration-700 ease-out [transform:translate(calc(var(--hg-px,0)*-10px),calc(var(--hg-py,0)*-6px))]"
        />
      </picture>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(6,10,15,.35),transparent_28%,transparent_62%,rgba(6,10,15,.45))]" />

      {/* Where the panels leave room. */}
      <div className="pointer-events-none absolute top-[var(--hg-top,64px)] right-[var(--hg-right,0px)] bottom-[var(--hg-bottom,220px)] left-[var(--hg-left,0px)]">
        {/* Your Walker: steps back when you are shown. */}
        <div
          className={`absolute bottom-0 left-1/2 aspect-[13/14] h-[min(100%,135vw)] transition-[transform,filter] duration-700 ease-out motion-reduce:transition-none ${
            isYou
              ? "[filter:brightness(.55)_saturate(.8)] [transform:translate(-22%,-4%)_scale(.78)]"
              : "[transform:translateX(-50%)]"
          }`}
        >
          <div
            className={`absolute inset-0 [transform:translate(calc(var(--hg-px,0)*8px),calc(var(--hg-py,0)*4px))] transition-transform duration-500 ease-out ${sway}`}
          >
            <span className="absolute bottom-[0.5%] left-1/2 h-[7%] w-[62%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(4,6,10,.6),transparent)]" />
            <Picture
              key={`${faction}-${stage}`}
              src={stageArt(`you-${faction}`, true, stage)}
              width={1040}
              height={1120}
              isPriority
              className="hp-hangar-in absolute inset-0 h-full w-full object-contain object-bottom"
            />
          </div>
        </div>

        {/* You, in front. */}
        <div
          className={`absolute bottom-0 left-1/2 aspect-[3/4] h-[min(96%,118vw)] transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none ${
            isYou
              ? "[transform:translateX(-40%)]"
              : "pointer-events-none opacity-0 [transform:translateX(-20%)]"
          }`}
        >
          <div className="absolute inset-0 transition-transform duration-500 ease-out [transform:translate(calc(var(--hg-px,0)*16px),calc(var(--hg-py,0)*6px))]">
            <span className="absolute bottom-[0.5%] left-1/2 h-[7%] w-[55%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(4,6,10,.6),transparent)]" />
            <Picture
              key={pilot}
              src={hangarPilotArt()}
              width={900}
              height={1200}
              isLazy={!isYou}
              className="absolute inset-0 h-full w-full object-contain object-bottom"
            />
          </div>
        </div>

        {/* A trophy is worn beside it: the part, from the Walker it came off. */}
        {trophy && !isYou && (
          <div
            data-testid="hp-hangar-trophy"
            className="hp-hangar-in absolute right-3 bottom-3 w-[5.5rem] overflow-hidden rounded-[6px] border border-[var(--hp-neon,#f2c14e)]/70 bg-[#0a1017]/70 shadow-[0_8px_24px_rgba(0,0,0,.45)] backdrop-blur-sm hp-big:w-32 landscape:right-6 landscape:bottom-6"
          >
            <span className="relative block aspect-[4/5] overflow-hidden">
              <Picture
                src={stageArt(trophy, true)}
                width={1040}
                height={1120}
                isLazy
                className="absolute top-[-6%] left-1/2 h-auto w-[170%] max-w-none -translate-x-1/2"
              />
            </span>
            <span className="block px-2 py-1.5 text-[11px] leading-tight text-[#e6e9ee] hp-big:text-sm">
              <span className="block font-semibold">
                {TROPHIES[trophy].name}
              </span>
              <span className="block text-[#a9b4c2]">
                {commanderById(trophy).name}
              </span>
            </span>
          </div>
        )}
      </div>

      {/* Light in the air, nearest, moves most. */}
      {!isStill && (
        <div className="pointer-events-none absolute inset-0 transition-transform duration-500 ease-out [transform:translate(calc(var(--hg-px,0)*22px),calc(var(--hg-py,0)*10px))]">
          {MOTES.map((place) => (
            <span
              key={place}
              className={`hp-hangar-mote absolute size-1 rounded-full bg-[#fff6dc] shadow-[0_0_8px_2px_rgba(255,236,190,.6)] ${place}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
