"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { SHIP_IDS, getShip, specFor } from "@/lib/shipwreck/ships";
import { MADE_UP, shortNameOf } from "@/lib/shipwreck/ships/names";
import {
  funnelPaintOf,
  type ShipId,
  type ShipSpec,
} from "@/lib/shipwreck/ships/types";
import { STORY_SURVIVED, storyOf } from "@/lib/shipwreck/story";
import { SHIPWRECK_VERSION } from "@/lib/shipwreck/version";
import { PARENT_LINES } from "../parentLine";
import Icon, { type IconName } from "./Icon";
import LiveryButton from "./LiveryButton";
import { FOCUS, PANEL, PRIMARY, SECONDARY } from "./styles";
import WreckPicker, {
  SinkChoice,
  WRECK_FATE,
  WreckButton,
  wreckWords,
} from "./WreckPicker";

interface TitleScreenProps {
  /** The chosen ship. */
  ship: ShipId;
  onShip: (ship: ShipId) => void;
  /** The chosen wreck (her own, or another ship's story) and its picker. */
  wreck?: ShipId;
  onWreck?: (wreck: ShipId) => void;
  /**
   * Another ship's wreck: whether she goes down just like its ship (1.29,
   * default true) and its two buttons in the wreck tray.
   */
  likeStory?: boolean;
  onLikeStory?: (likeStory: boolean) => void;
  onRealNight: () => void;
  onWhatIf: () => void;
  /** Line them up: every ship side by side at her real size. */
  onLineUp?: () => void;
  /** The chosen ship's livery (null: hers) and the paint button's choice. */
  livery?: string | null;
  onLivery?: (id: string) => void;
}

const COMING: string[] = [];

/** The What if? button's words and icon, by what sank her. */
const WHAT_IF: Record<
  ShipSpec["cause"],
  {
    label: string;
    icon: IconName;
  }
> = {
  iceberg: {
    label: "What if? Choose where the iceberg opens the hull",
    icon: "iceberg",
  },
  torpedo: { label: "What if? Choose where torpedoes hit", icon: "torpedo" },
  mine: {
    label:
      "What if? Choose where mines hit, and her portholes, doors and engines",
    icon: "mine",
  },
  storm: {
    label: "What if? Choose what lets the lake in, and the storm",
    icon: "storm",
  },
  rocks: {
    label:
      "What if? Choose where the rocks open the hull, and which way the wind blows",
    icon: "rocks",
  },
  wave: {
    label: "What if? Choose what the wave smashes, and how big the wave is",
    icon: "wave",
  },
  collision: {
    label: "What if? Choose where HMS Hawke's bow hits",
    icon: "collision",
  },
};

/**
 * A small side picture of a ship from her own data (bow to the right): her
 * hull to the deck edge, her superstructure and her funnels, so each card
 * shows which ship it is without reading (one tall funnel, four, or a
 * laker's long low hull).
 */
interface ShipPictureProps {
  spec: ShipSpec;
  /** Her livery (null: hers): the funnels' paint. */
  livery?: string | null;
}

function ShipPicture({ spec, livery = null }: ShipPictureProps) {
  const funnelPaint = funnelPaintOf(spec, livery);
  const x0 = spec.stations[0].x;
  const x1 = spec.stations[spec.stations.length - 1].x;
  const top = Math.max(
    ...spec.funnels.map((f) => f.topZ),
    ...spec.superstructure.map((b) => b.topZ),
    ...spec.stations.map((st) => spec.sheerZ(st.x))
  );
  // One scale for every ship: a longer ship is a longer picture.
  const S = 0.42;
  const W = (x1 - x0) * S;
  const H = top * S;
  const X = (x: number) => (x - x0) * S;
  const Z = (z: number) => (top - z) * S;
  const keel = spec.stations.map(
    (st) => `${X(st.x).toFixed(1)},${Z(st.offsets[0][0]).toFixed(1)}`
  );
  const sheer = spec.stations.map(
    (st) => `${X(st.x).toFixed(1)},${Z(spec.sheerZ(st.x)).toFixed(1)}`
  );
  return (
    <svg
      viewBox={`0 0 ${W.toFixed(1)} ${H.toFixed(1)}`}
      aria-hidden="true"
      data-testid={`shipwreck-ship-picture-${spec.id}`}
      className="h-4 w-auto max-w-20 sm:h-5"
    >
      {spec.superstructure.map((b, i) => (
        <rect
          key={`s${i}`}
          x={X(b.fromX)}
          y={Z(b.topZ)}
          width={(b.toX - b.fromX) * S}
          height={(b.topZ - spec.sheerZ((b.fromX + b.toX) / 2)) * S + 0.5}
          className="fill-slate-200"
        />
      ))}
      {spec.funnels.map((f, i) => (
        <rect
          key={`f${i}`}
          data-funnel={i}
          x={X(f.x - 2.5)}
          y={Z(f.topZ)}
          width={5 * S}
          height={(f.topZ - f.baseZ) * S + 2}
          // Her own funnel paint in her livery (the Carpathia's 1918
          // grey), else buff.
          fill={
            funnelPaint
              ? `#${funnelPaint.funnel.toString(16).padStart(6, "0")}`
              : "#e0a85a"
          }
        />
      ))}
      <path
        d={`M${sheer.join("L")}L${[...keel].reverse().join("L")}Z`}
        className="fill-slate-400"
      />
    </svg>
  );
}

/**
 * The title over the slowly circling, lit ship (1.24 rethink): the ship is
 * the picture, so the words sit in a thin band at the top and every choice
 * in one dock at the bottom: a single row of small ship chips, then Play,
 * What if?, the wreck button and the paint brush. The wreck cards and the
 * paints open only when asked for.
 */
export default function TitleScreen({
  ship,
  onShip,
  wreck = ship,
  onWreck,
  likeStory = true,
  onLikeStory,
  onRealNight,
  onWhatIf,
  onLineUp,
  livery = null,
  onLivery,
}: TitleScreenProps) {
  const spec = specFor(ship, wreck);
  // Another ship's wreck (a crossover): the play button says so.
  const crossover = wreck !== ship;
  const story = storyOf(spec);
  const whatIf = WHAT_IF[spec.cause];
  const [wrecksOpen, setWrecksOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  // The ship chips are one sideways row: keep the chosen ship's chip in
  // view (a saved choice may be far along the row).
  const picker = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const strip = picker.current;
    const card = strip?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!strip || !card || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollLeft =
      card.offsetLeft - (strip.clientWidth - card.offsetWidth) / 2;
  }, [ship]);

  return (
    <main
      data-testid="shipwreck-screen"
      className="pointer-events-none absolute inset-0 flex flex-col justify-between"
    >
      {/* Top band: the name, the grown-ups' line, What's new. */}
      <div
        className={`flex w-full flex-col items-center gap-1 bg-gradient-to-b from-slate-950/80 via-slate-950/40 to-transparent px-4 pb-8 pt-3 text-center short:pb-4 short:pt-1 ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        <div className="relative flex w-full max-w-4xl items-center justify-center">
          {onLineUp && (
            // Line them up (one small way in, balancing What's new).
            <button
              type="button"
              data-testid="shipwreck-lineup-open"
              aria-label="Line them up: every ship at her real size"
              onClick={onLineUp}
              className={`pointer-events-auto absolute left-0 top-1/2 inline-flex min-h-11 -translate-y-1/2 touch-manipulation items-center gap-1 rounded-full px-2 text-xs font-semibold text-sky-300 underline underline-offset-4 hover:text-sky-200 sm:text-sm ${FOCUS}`}
            >
              <Icon name="lineup" className="size-5 shrink-0" />
              Line up
            </button>
          )}
          <h1
            data-testid="shipwreck-title"
            className="text-3xl font-semibold tracking-wide text-slate-50 drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] sm:text-5xl short:text-2xl"
          >
            Shipwreck
          </h1>
          <Link
            href="/shipwreck/versions"
            className={`pointer-events-auto absolute right-0 top-1/2 inline-flex min-h-11 -translate-y-1/2 items-center rounded-full px-2 text-xs font-semibold text-sky-300 underline underline-offset-4 hover:text-sky-200 sm:text-sm ${FOCUS}`}
          >
            What&apos;s new
            <span className="sr-only"> · v{SHIPWRECK_VERSION}</span>
          </Link>
        </div>
        <button
          type="button"
          aria-expanded={aboutOpen}
          aria-label={aboutOpen ? "For grown-ups: show less" : undefined}
          onClick={() => setAboutOpen((o) => !o)}
          className={`pointer-events-auto max-w-xl touch-manipulation rounded-lg px-2 text-xs leading-snug text-slate-300 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] sm:text-sm short:max-w-3xl ${FOCUS}`}
        >
          <span
            data-testid="shipwreck-parent-line"
            className={aboutOpen ? "block" : "line-clamp-2 short:line-clamp-1"}
          >
            {crossover
              ? `${PARENT_LINES[wreck]
                  .replace(
                    " You can walk her open decks and some of her rooms.",
                    ""
                  )
                  .replace(
                    " You can walk her open decks.",
                    ""
                  )} Here the ${spec.name} takes her place: ${
                  likeStory && onLikeStory
                    ? STORY_SURVIVED.includes(wreck)
                      ? `she settles and stays afloat just as the ${getShip(wreck).name} did.`
                      : `she goes down just as the ${getShip(wreck).name} did, at the same pace.`
                    : "what happens next is the game's physics, not history."
                }`
              : PARENT_LINES[ship]}
          </span>
        </button>
      </div>

      {/* Bottom dock: the ships, then what to do. */}
      <div
        className={`relative flex w-full flex-col items-center gap-2 bg-gradient-to-t from-slate-950/85 via-slate-950/50 to-transparent px-2 pt-10 sm:gap-3 short:gap-1.5 short:pt-4 ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        {onWreck && wrecksOpen && (
          // A tap anywhere else closes the wreck cards.
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            onClick={() => setWrecksOpen(false)}
            // safe-area-ok: an invisible tap-to-close backdrop, nothing on it
            className="pointer-events-auto fixed inset-0 z-10 cursor-default"
          />
        )}
        {onWreck && wrecksOpen && (
          <div
            role="dialog"
            aria-label="What happens to her"
            data-testid="shipwreck-wreck-tray"
            className={`${PANEL} pointer-events-auto absolute bottom-full left-1/2 z-20 mb-1 w-[24rem] max-w-[calc(100vw-1.5rem)] -translate-x-1/2 p-2`}
          >
            <WreckPicker
              ship={ship}
              wreck={wreck}
              onWreck={(w) => {
                onWreck(w);
                // Another ship's wreck stays open on how she sinks.
                if (w === ship || !onLikeStory) setWrecksOpen(false);
              }}
            />
            {crossover && onLikeStory && (
              <div className="mt-2 border-t border-white/10 pt-2">
                <SinkChoice
                  wreck={wreck}
                  likeStory={likeStory}
                  onLikeStory={(v) => {
                    onLikeStory(v);
                    setWrecksOpen(false);
                  }}
                />
              </div>
            )}
          </div>
        )}
        <div
          role="radiogroup"
          aria-label="Choose a ship"
          ref={picker}
          className="pointer-events-auto flex w-full max-w-full shrink-0 snap-x gap-1 overflow-x-auto overscroll-x-contain px-1 py-1 [scrollbar-width:none] md:w-auto [&::-webkit-scrollbar]:hidden"
        >
          {SHIP_IDS.map((id) => {
            const s = getShip(id);
            const on = id === ship;
            const length = Math.round(s.loa);
            const madeUp = MADE_UP.has(id);
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={
                  madeUp
                    ? `Ship: ${s.name}, a made-up ship from a film, ${length} metres long`
                    : `Ship: ${s.name}, ${s.year}, ${length} metres long`
                }
                data-testid={`shipwreck-ship-${id}`}
                onClick={() => onShip(id)}
                className={`pointer-events-auto flex min-h-14 shrink-0 snap-center touch-manipulation flex-col items-center justify-center gap-0.5 rounded-xl border px-1.5 py-1 active:scale-95 sm:px-2 short:min-h-12 ${
                  on
                    ? "border-sky-300/80 bg-sky-500/30 ring-2 ring-sky-400/60"
                    : "border-white/10 bg-slate-950/45 hover:bg-slate-900/70"
                } ${FOCUS}`}
              >
                <ShipPicture spec={s} livery={on ? livery : null} />
                <span
                  className={`flex items-center gap-1 whitespace-nowrap text-sm font-semibold leading-tight ${on ? "text-white" : "text-slate-300"}`}
                >
                  {madeUp && (
                    <span
                      role="img"
                      aria-label="A made-up ship from a film"
                      data-testid={`shipwreck-made-up-${id}`}
                      className="inline-flex"
                    >
                      <Icon name="film-strip" className="size-3.5" />
                    </span>
                  )}
                  {shortNameOf(s)}
                </span>
              </button>
            );
          })}
          {COMING.map((name) => (
            <div
              key={name}
              className={`${PANEL} hidden shrink-0 flex-col items-start px-4 py-2 opacity-50 sm:flex`}
              aria-label={`${name}: coming soon`}
            >
              <span className="text-base font-semibold text-slate-300">
                {name}
              </span>
              <span className="text-xs text-slate-400">Coming soon</span>
            </div>
          ))}
        </div>
        <div className="flex w-full max-w-xl flex-wrap items-center sm:w-auto sm:max-w-none short:w-auto short:max-w-none justify-center gap-2 pb-2 sm:flex-nowrap sm:gap-3 short:flex-nowrap short:pb-1">
          <button
            type="button"
            data-testid="shipwreck-real-night"
            aria-label={
              crossover
                ? `Play: the ${spec.name} meets ${wreckWords(wreck)}${
                    likeStory && onLikeStory
                      ? `, and ${WRECK_FATE[wreck].words} like the ${getShip(wreck).name}`
                      : ""
                  }`
                : `${story.realLabel}: watch what happened`
            }
            onClick={onRealNight}
            className={`${PRIMARY} w-full min-w-0 px-4 sm:w-auto sm:px-7 short:w-auto`}
          >
            <Icon
              name={crossover ? "play" : "clock"}
              className="size-7 shrink-0 sm:size-8"
            />
            <span className="truncate">
              {crossover ? "Play" : story.realLabel}
            </span>
          </button>
          <button
            type="button"
            data-testid="shipwreck-what-if"
            aria-label={whatIf.label}
            onClick={onWhatIf}
            className={`${SECONDARY} flex-1 px-4 sm:flex-none sm:px-7 short:flex-none`}
          >
            <Icon name={whatIf.icon} className="size-7 sm:size-8" />
            What if?
          </button>
          {onWreck && (
            <WreckButton
              ship={ship}
              wreck={wreck}
              open={wrecksOpen}
              onToggle={() => setWrecksOpen((o) => !o)}
              likeStory={likeStory || !onLikeStory}
            />
          )}
          {onLivery && (
            <div className="shrink-0">
              <LiveryButton
                spec={spec}
                livery={livery}
                onChange={(id) => {
                  setWrecksOpen(false);
                  onLivery(id);
                }}
                bubble="above"
              />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
