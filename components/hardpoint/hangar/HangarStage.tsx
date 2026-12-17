"use client";

import { useEffect, useRef, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { PilotBody } from "@/lib/hardpoint/costar/costars";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { titleArt } from "../art/art";
import type { HangarInsets, HangarSubject, HangarViewer } from "./viewer";

interface HangarStageProps {
  faction: FactionId;
  stage: WalkerStageId;
  /** The commander whose part your Walker wears. */
  trophy: CommanderId | null;
  /** Who you fly as: the figure is built again when it changes. */
  pilot: PilotBody;
  subject: HangarSubject;
  /** The part of the screen the header and panel cover. */
  insets: HangarInsets;
  /** What a screen reader calls the picture. */
  label: string;
}

const KEY_TURN = 0.3;

/**
 * Your Walker and you in live 3D, to turn and zoom (0.42.0). The viewer is
 * its own chunk, loaded here. Where there is no WebGL, or the browser takes
 * it back, the title's picture stands in.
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
  const hostRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<HangarViewer | null>(null);
  const [state, setState] = useState<"loading" | "live" | "picture">("loading");
  const latest = useRef({ subject, insets, trophy });

  useEffect(() => {
    latest.current = { subject, insets, trophy };
    viewerRef.current?.setTrophy(trophy);
    viewerRef.current?.setSubject(subject);
    viewerRef.current?.setInsets(insets);
  }, [subject, insets, trophy]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let isGone = false;
    const drop = () => {
      const viewer = viewerRef.current;
      viewerRef.current = null;
      viewer?.dispose();
    };
    const open = async () => {
      try {
        const { openHangar } = await import("./viewer");
        if (isGone) return;
        viewerRef.current = openHangar({
          host,
          faction,
          stage,
          isStill,
          ...latest.current,
          onReady: () => setState("live"),
          onLost: () => {
            drop();
            setState("picture");
          },
        });
      } catch {
        // No WebGL, or the chunk didn't load (offline).
        host.replaceChildren();
        if (!isGone) setState("picture");
      }
    };
    void open();
    return () => {
      isGone = true;
      drop();
    };
    // `pilot` is read by the viewer through ../pilot.ts: a new figure.
  }, [faction, stage, isStill, pilot]);

  return (
    <div
      role="img"
      aria-label={`${label}. Arrow keys turn it.`}
      tabIndex={0}
      data-testid="hp-hangar-stage"
      data-state={state}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") viewerRef.current?.turn(-KEY_TURN);
        else if (event.key === "ArrowRight") viewerRef.current?.turn(KEY_TURN);
      }}
      className="absolute inset-0 cursor-grab touch-none overflow-hidden select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset active:cursor-grabbing"
    >
      <div
        ref={hostRef}
        className={`absolute inset-0 transition-opacity duration-500 ${
          state === "live" ? "" : "opacity-0"
        }`}
      />
      {state === "picture" && (
        <picture>
          <source
            media="(orientation: landscape)"
            srcSet={titleArt(faction, true, stage)}
          />
          <img
            src={titleArt(faction, false, stage)}
            alt=""
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover object-top landscape:right-[-8%] landscape:left-auto landscape:w-auto landscape:max-w-none landscape:object-contain"
          />
        </picture>
      )}
    </div>
  );
}
