"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { commanderById } from "@/lib/hardpoint/commander/commanders";
import type { Path, PathNode, PathNodeState } from "@/lib/hardpoint/path/path";
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "../commander/Portrait";
import FactionEmblem from "../faction/FactionEmblem";
import { DISPLAY } from "../styles";
import PathGlyph from "./PathGlyph";

interface PathStripProps {
  /** Where the marker stood before this battle (null: it just appears). */
  before: Path | null;
  after: Path;
  /** A loss that doesn't move the marker shakes it once. */
  isWin: boolean;
  /** The marker has landed (and had a moment to sit): cards may show. */
  onSettled?: () => void;
}

/** The marker's slide (the design: about 600 ms, ease-out). */
const MOVE_MS = 600;
/** A beat on the old node first, so you see where it came from. */
const MOVE_DELAY_MS = 450;
/**
 * After it lands, before anything shows over the path: long enough for a
 * promotion's Scrap to finish counting up.
 */
const SETTLE_MS = 1000;

function canAnimate(): boolean {
  return (
    typeof Element !== "undefined" &&
    typeof Element.prototype.animate === "function"
  );
}

/**
 * Where a node's name sits under it (0.25.1): centred, or, near an edge of
 * the strip, run off to the side with room (from just before its node, or
 * ending just after it), or hidden when it fits neither way. Half a word
 * under the strip's edge reads as a mistake: a name shows whole or not at
 * all.
 */
export type LabelAnchor = "center" | "after" | "before" | "hidden";

/** The strip's faded edges, as a share of its width (the mask below). */
const LABEL_EDGE = 0.04;
/** How far an off-centre name reaches back past its node, in px. */
const LABEL_OVERHANG = 8;

/**
 * Where a name `width` wide fits under a node centred at `center`, inside
 * `left`..`right` (the strip, less its faded edges).
 */
export function anchorFor(
  center: number,
  width: number,
  left: number,
  right: number
): LabelAnchor {
  const fits = (from: number) => from >= left && from + width <= right;
  if (fits(center - width / 2)) return "center";
  if (center - width / 2 < left && fits(center - LABEL_OVERHANG)) {
    return "after";
  }
  if (center + width / 2 > right && fits(center + LABEL_OVERHANG - width)) {
    return "before";
  }
  return "hidden";
}

/** The name's box under its node, for each anchor. */
const ANCHOR_BOX: Record<LabelAnchor, string> = {
  center: "left-1/2 -translate-x-1/2",
  after: "left-[calc(50%-0.5rem)]",
  before: "right-[calc(50%-0.5rem)]",
  hidden: "left-1/2 -translate-x-1/2 opacity-0",
};

/** A signpost's post stays under its node whichever way the sign runs. */
const POST: Record<LabelAnchor, string> = {
  center: "self-center",
  after: "ml-2 self-start",
  before: "mr-2 self-end",
  hidden: "self-center",
};

/** Two anchor maps with the same entries. */
function isSameAnchors(
  a: ReadonlyMap<string, LabelAnchor>,
  b: ReadonlyMap<string, LabelAnchor>
): boolean {
  if (a.size !== b.size) return false;
  for (const [id, anchor] of a) if (b.get(id) !== anchor) return false;
  return true;
}

const SEGMENT_LIT = "bg-[#f2a93b] shadow-[0_0_6px_rgba(255,193,69,.3)]";
/** Narrow columns for star slots (they have no name under them). */
const COLUMN: Record<PathNode["kind"], string> = {
  star: "w-14 hp-big:w-20",
  rank: "w-24 hp-big:w-32",
  drill: "w-24 hp-big:w-32",
  graduation: "w-24 hp-big:w-32",
  landmark: "w-24 hp-big:w-32",
};

const SEGMENT_DIM =
  "bg-[repeating-linear-gradient(90deg,#475569_0_6px,transparent_6px_11px)] opacity-70";

const LABEL: Record<PathNodeState, string> = {
  done: "text-[#e6edf0]/70",
  current: "text-[#ffc145]",
  ahead: "text-[#e6edf0]/35",
};

/** What a node is called to a screen reader. */
function spoken(node: PathNode, state: PathNodeState): string {
  const where =
    state === "current" ? "you are here" : state === "done" ? "done" : "ahead";
  return `${node.label}, ${where}`;
}

/** A node's name under the line: a signpost for a landmark. */
function NodeLabel({
  node,
  state,
  anchor,
}: {
  node: PathNode;
  state: PathNodeState;
  anchor: LabelAnchor;
}) {
  if (node.kind === "star") return null;
  if (node.kind === "landmark") {
    return (
      <span className="flex flex-col">
        <span
          aria-hidden="true"
          className={`h-2 w-px ${POST[anchor]} ${state === "done" ? "bg-[#ffc145]/80" : "bg-[#64748b]/50"}`}
        />
        <span
          data-testid={`hp-path-landmark-${node.unlock}`}
          data-state={state}
          className={`${DISPLAY} max-w-[5.5rem] rounded-md border px-1.5 py-0.5 text-center text-[10px] leading-tight font-bold tracking-wider uppercase transition-colors duration-300 hp-big:max-w-[7.5rem] hp-big:px-2 hp-big:py-1 hp-big:text-xs ${
            state === "done"
              ? "border-[#ffc145]/80 bg-[#ffc145]/10 text-[#ffc145]"
              : "border-dashed border-[#64748b]/60 bg-[#0b0f14]/60 text-[#94a3b8]/60"
          }`}
        >
          {node.label}
        </span>
      </span>
    );
  }
  return (
    <span
      className={`${DISPLAY} max-w-[5.5rem] pt-1 text-center text-[11px] leading-tight font-bold tracking-wide uppercase transition-colors duration-300 hp-big:max-w-[7.5rem] hp-big:text-sm ${LABEL[state]}`}
    >
      {node.label}
    </span>
  );
}

/**
 * The strip of nodes (0.25.0): done lit, ahead dim, the marker (your
 * faction's emblem) on where you are, the next foe on the road out of it.
 * The marker slides once from where it stood (a FLIP with the Web
 * Animations API, so no inline styles), lighting what it passes; a loss
 * that holds it shakes it once. Reduced motion: it just appears. The strip
 * scrolls so the marker sits near the middle.
 */
export default function PathStrip({
  before,
  after,
  isWin,
  onSettled,
}: PathStripProps) {
  const isReduced = usePrefersReducedMotion();
  const fromId = before?.nodes[before.at]?.id;
  const fromIndex = fromId ? after.nodes.findIndex((n) => n.id === fromId) : -1;
  const isMoving = fromIndex !== -1 && fromIndex !== after.at;
  const [isAnimated] = useState(() => isMoving && !isReduced && canAnimate());
  const [isLanded, setIsLanded] = useState(!isAnimated);
  const isShaking = before !== null && !isWin && !isMoving;
  const scrollerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);
  /** Where each node's name sits (centred until measured). */
  const [anchors, setAnchors] = useState<ReadonlyMap<string, LabelAnchor>>(
    () => new Map()
  );

  const measureLabels = useCallback(() => {
    const scroller = scrollerRef.current;
    const list = listRef.current;
    if (!scroller || !list) return;
    const box = scroller.getBoundingClientRect();
    const edge = box.width * LABEL_EDGE;
    const next = new Map<string, LabelAnchor>();
    for (const el of list.querySelectorAll<HTMLElement>("[data-label]")) {
      const slot = el.parentElement?.getBoundingClientRect();
      if (!slot || !el.dataset.label) continue;
      next.set(
        el.dataset.label,
        anchorFor(
          slot.left + slot.width / 2,
          el.getBoundingClientRect().width,
          box.left + edge,
          box.right - edge
        )
      );
    }
    setAnchors((prev) => (isSameAnchors(prev, next) ? prev : next));
  }, []);

  // Re-measured as the strip scrolls or the screen turns.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    let frame = 0;
    const onChange = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(measureLabels);
    };
    scroller.addEventListener("scroll", onChange, { passive: true });
    window.addEventListener("resize", onChange);
    return () => {
      window.cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", onChange);
      window.removeEventListener("resize", onChange);
    };
  }, [measureLabels]);

  // The marker just left of the middle, its foe just right of it.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const to = listRef.current?.children[after.at];
    if (!scroller || !(to instanceof HTMLElement)) return;
    scroller.scrollLeft = Math.max(
      0,
      to.offsetLeft + to.offsetWidth / 2 + 24 - scroller.clientWidth / 2
    );
    // Where the names fit is only known once laid out and scrolled, and
    // it must be set before paint so no half-cut name ever shows.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    measureLabels();
  }, [after.at, measureLabels]);

  // The slide: drawn at its new node, played from the old one.
  useLayoutEffect(() => {
    if (!isAnimated) return;
    const list = listRef.current;
    const from = list?.children[fromIndex];
    const to = list?.children[after.at];
    const marker = markerRef.current;
    if (
      !marker ||
      !(from instanceof HTMLElement) ||
      !(to instanceof HTMLElement)
    ) {
      const timer = window.setTimeout(() => setIsLanded(true), 0);
      return () => window.clearTimeout(timer);
    }
    const dx = from.offsetLeft - to.offsetLeft;
    const slide = marker.animate(
      [{ transform: `translateX(${dx}px)` }, { transform: "translateX(0)" }],
      {
        duration: MOVE_MS,
        delay: MOVE_DELAY_MS,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "backwards",
      }
    );
    slide.onfinish = () => setIsLanded(true);
    return () => slide.cancel();
  }, [isAnimated, fromIndex, after.at]);

  useEffect(() => {
    if (!isLanded || !onSettled) return;
    if (!isAnimated) {
      onSettled();
      return;
    }
    const timer = window.setTimeout(onSettled, SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [isLanded, isAnimated, onSettled]);

  /** Where the marker is drawn as standing: the old node until it lands. */
  const shownAt = isLanded ? after.at : fromIndex;
  const beforeState = (id: string) =>
    before?.nodes.find((n) => n.id === id)?.state;
  const stateOf = (node: PathNode, i: number): PathNodeState => {
    if (isLanded) return node.state;
    if (node.kind === "landmark") return beforeState(node.id) ?? node.state;
    return i < shownAt ? "done" : i === shownAt ? "current" : "ahead";
  };
  const foeId = after.nodes.find((n) => n.commander)?.commander;
  const foe = foeId ? commanderById(foeId) : null;

  return (
    <div
      ref={scrollerRef}
      data-testid="hp-path-strip"
      className="w-full touch-pan-x overflow-x-auto overscroll-x-contain [scrollbar-width:none] [-webkit-mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)] [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)] [&::-webkit-scrollbar]:hidden"
    >
      <ol
        ref={listRef}
        aria-label="Your path"
        className="relative flex w-max px-[calc(50%-3rem)] hp-big:px-[calc(50%-4rem)]"
      >
        {after.nodes.map((node, i) => {
          const state = stateOf(node, i);
          const isLast = i === after.nodes.length - 1;
          const isMarker = i === after.at;
          return (
            <li
              key={node.id}
              data-node={node.id}
              data-kind={node.kind}
              data-state={state}
              aria-label={spoken(node, state)}
              aria-current={state === "current" ? "step" : undefined}
              className={`relative flex shrink-0 flex-col items-center ${COLUMN[node.kind]} ${
                isMarker && !isLast ? "mr-10 hp-big:mr-12" : ""
              }`}
            >
              {/* Above the line: the marker on its node, the foe on the
                  road out of it. */}
              <div className="relative flex h-28 w-full items-end justify-center pb-1 hp-big:h-36">
                {isMarker && (
                  <>
                    <span
                      ref={markerRef}
                      data-testid="hp-path-marker"
                      data-faction={after.faction}
                      aria-hidden="true"
                      className={`relative z-20 flex flex-col items-center ${
                        isShaking ? "hp-shake [animation-delay:450ms]" : ""
                      }`}
                    >
                      <span className="flex size-10 items-center justify-center rounded-xl border-2 border-[#ffc145] bg-gradient-to-b from-[#1f2a35] to-[#0b0f14] shadow-[0_6px_14px_rgba(0,0,0,.65)] hp-big:size-12">
                        <FactionEmblem
                          faction={after.faction}
                          className="size-6 hp-big:size-7"
                        />
                      </span>
                      <span className="-mt-px h-0 w-0 border-x-[6px] border-t-[7px] border-x-transparent border-t-[#ffc145]" />
                    </span>
                    {foe && (
                      <span
                        data-testid="hp-path-foe"
                        data-commander={foe.id}
                        className={`absolute bottom-2 left-[calc(100%+1.25rem)] z-10 flex -translate-x-1/2 hp-big:left-[calc(100%+1.5rem)] flex-col items-center gap-1 transition-opacity duration-300 ${
                          isLanded ? "opacity-100" : "opacity-0"
                        }`}
                      >
                        <span className="flex flex-col items-center leading-none">
                          <span
                            className={`${DISPLAY} text-[9px] font-bold tracking-[0.2em] text-[#fca5a5] uppercase hp-big:text-[11px]`}
                          >
                            Next
                          </span>
                          <span
                            className={`${DISPLAY} mt-0.5 w-24 text-center text-[11px] leading-tight font-bold text-[#e6edf0] hp-big:w-32 hp-big:text-sm`}
                          >
                            {foe.name}
                          </span>
                        </span>
                        <span
                          className={`relative h-12 w-11 overflow-hidden rounded-lg ring-2 ring-[#fca5a5]/60 shadow-[0_6px_14px_rgba(0,0,0,.6)] hp-big:h-16 hp-big:w-14 ${PORTRAIT_TILE[foe.id]}`}
                        >
                          <Portrait id={foe.id} className={PORTRAIT_FILL} />
                        </span>
                      </span>
                    )}
                  </>
                )}
              </div>
              {/* The line, and the node on it. */}
              <div className="relative flex h-12 w-full items-center justify-center hp-big:h-16">
                {/* The line in halves, so columns of any width join up:
                    lit up to where the marker stands. */}
                {i > 0 && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-1/2 left-0 h-1 w-1/2 -translate-y-1/2 transition-colors duration-300 hp-big:h-1.5 ${
                      i <= shownAt ? SEGMENT_LIT : SEGMENT_DIM
                    }`}
                  />
                )}
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-1/2 left-1/2 h-1 -translate-y-1/2 transition-colors duration-300 hp-big:h-1.5 ${
                      isMarker
                        ? "w-[calc(50%+2.5rem)] hp-big:w-[calc(50%+3rem)]"
                        : "w-1/2"
                    } ${i + 1 <= shownAt ? SEGMENT_LIT : SEGMENT_DIM}`}
                  />
                )}
                <span className="relative z-10 flex items-center justify-center">
                  <PathGlyph
                    node={node}
                    state={state}
                    number={node.kind === "drill" ? i + 1 : undefined}
                  />
                </span>
              </div>
              <div className="relative h-12 w-full hp-big:h-16">
                <div
                  data-label={node.id}
                  data-anchor={anchors.get(node.id) ?? "center"}
                  className={`absolute top-0 flex w-max transition-opacity duration-200 ${
                    ANCHOR_BOX[anchors.get(node.id) ?? "center"]
                  }`}
                >
                  <NodeLabel
                    node={node}
                    state={state}
                    anchor={anchors.get(node.id) ?? "center"}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
