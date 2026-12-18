"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { cueScore } from "../audio/scoreCues";
import { playSound } from "../audio/sound";
import {
  BADGE_LANDS_MS,
  OLD_BADGE_MS,
  piecesOf,
  promotionWay,
} from "./promotions";
import RankBadge from "./RankBadge";

interface PromotionBadgeProps {
  from: number;
  to: number;
}

const FALL = "cubic-bezier(0.6, 0, 0.9, 0.4)";
/** Pieces: seen coming, not just landing. */
const COME = "cubic-bezier(0.35, 0, 0.75, 0.75)";
const SETTLE = "cubic-bezier(0.2, 0.9, 0.3, 1)";
const SPARKS = 18;

/**
 * A promotion (0.57.0): the badge you had, and then the new one, which
 * turns up its own way at every rank. The last frame is simply the badge.
 */
export default function PromotionBadge({ from, to }: PromotionBadgeProps) {
  const root = useRef<HTMLDivElement>(null);
  const isReduced = usePrefersReducedMotion();
  const way = promotionWay(to);
  const pieces = piecesOf(way);

  useLayoutEffect(() => {
    const at = root.current;
    if (!at || isReduced || typeof at.animate !== "function") return;
    const made: Animation[] = [];
    const one = (name: string) => at.querySelector(`[data-part=${name}]`);
    const play = (
      el: Element | null,
      frames: Keyframe[],
      delay: number,
      duration: number,
      easing = "linear",
      fill: FillMode = "backwards"
    ) => {
      if (el) made.push(el.animate(frames, { delay, duration, easing, fill }));
    };
    const lands = BADGE_LANDS_MS;
    const go = OLD_BADGE_MS;
    const badge = one("badge");
    const old = one("old");
    const hidden = { opacity: 0 };
    const isCoin = way === "coin";
    const isCrown = way === "crown";

    // The old one goes.
    play(
      old,
      isCoin
        ? [
            { opacity: 1, transform: "perspective(600px) rotateY(0deg)" },
            { opacity: 1, transform: "perspective(600px) rotateY(90deg)" },
          ]
        : isCrown
          ? [
              { opacity: 1, transform: "none", filter: "brightness(1)" },
              {
                opacity: 1,
                transform: "scale(0.8)",
                filter: "brightness(4)",
                offset: 0.7,
              },
              { opacity: 0, transform: "scale(2.4)", filter: "brightness(6)" },
            ]
          : [
              { opacity: 1, transform: "none" },
              { opacity: 1, transform: "none", offset: 0.6 },
              { opacity: 0, transform: "scale(0.9)" },
            ],
      0,
      isCoin ? go + 60 : go
    );

    // And the new one is there.
    const rest = lands - go;
    if (way === "stamp" || isCrown)
      play(
        badge,
        [
          {
            opacity: 0,
            transform: `scale(${isCrown ? 6 : 3.4}) rotate(-14deg)`,
          },
          { opacity: 1, offset: 0.4 },
          { opacity: 1, transform: "none" },
        ],
        go,
        rest,
        FALL
      );
    if (isCoin)
      play(
        badge,
        [
          { opacity: 0, transform: "perspective(600px) rotateY(-90deg)" },
          {
            opacity: 1,
            transform: "perspective(600px) rotateY(-89deg)",
            offset: 0.01,
          },
          { opacity: 1, transform: "perspective(600px) rotateY(1080deg)" },
        ],
        go + 60,
        rest + 500,
        "cubic-bezier(0.15, 0.6, 0.25, 1)"
      );
    if (way === "scan") {
      play(
        badge,
        [
          { clipPath: "inset(130% -30% -30% -30%)" },
          { clipPath: "inset(-30% -30% -30% -30%)" },
        ],
        go,
        rest
      );
      play(
        one("line"),
        [
          { opacity: 1, top: "130%" },
          { opacity: 1, top: "-30%" },
          { opacity: 0, top: "-30%" },
        ],
        go,
        rest + 20,
        "linear",
        "none"
      );
    }
    if (way === "forge")
      play(
        badge,
        [
          {
            opacity: 0,
            transform: "scale(0.7)",
            filter: "brightness(9) blur(10px)",
          },
          {
            opacity: 1,
            transform: "scale(1.12)",
            filter: "brightness(9) blur(4px)",
            offset: 0.35,
          },
          { opacity: 1, transform: "none", filter: "brightness(1) blur(0px)" },
        ],
        go,
        rest + 700,
        "ease-out"
      );
    if (way === "echo") {
      play(badge, [hidden, hidden], go - 100, rest + 100);
      at.querySelectorAll("[data-part=echo]").forEach((el, i) =>
        play(
          el,
          [
            { opacity: 0, transform: `scale(${5 - i})` },
            { opacity: 0.9, transform: "none" },
          ],
          go - 120 + i * 130,
          rest + 120 - i * 130,
          SETTLE
        )
      );
    }
    if (pieces.length > 0) {
      play(badge, [hidden, hidden], 0, lands);
      at.querySelectorAll("[data-part=piece]").forEach((el, i) => {
        const { x, y, turn } = pieces[i];
        const late = (i / pieces.length) * rest * 0.35;
        play(
          el,
          [
            {
              opacity: 0,
              transform: `translate(${x}%, ${y}%) rotate(${turn}deg) scale(1.6)`,
            },
            { opacity: 1, offset: 0.35 },
            { opacity: 1, transform: "none" },
          ],
          go - 80 + late,
          rest + 80 - late,
          COME
        );
      });
    } else if (way !== "echo") play(badge, [hidden, hidden], 0, go);

    // It lands.
    const weight = isCrown ? 2.2 : way === "scan" || way === "forge" ? 0.5 : 1;
    play(
      at,
      [
        { transform: "none" },
        { transform: `translate(${4 * weight}px, ${-5 * weight}px)` },
        { transform: `translate(${-4 * weight}px, ${3 * weight}px)` },
        { transform: `translate(${2 * weight}px, ${-1 * weight}px)` },
        { transform: "none" },
      ],
      lands,
      260
    );
    at.querySelectorAll("[data-part=spark]").forEach((el, i) => {
      const a = (i / SPARKS) * Math.PI * 2 + (i % 3) * 0.2;
      const far = (70 + ((i * 53) % 70)) * (isCrown ? 2 : 1);
      const turn = `rotate(${a}rad)`;
      play(
        el,
        [
          { opacity: 1, transform: `${turn} translateX(40px) scaleX(0.4)` },
          { opacity: 1, offset: 0.5 },
          { opacity: 0, transform: `${turn} translateX(${far + 40}px)` },
        ],
        lands,
        380 + ((i * 37) % 200),
        SETTLE,
        "none"
      );
    });
    play(
      one("flash"),
      [
        { opacity: 0.9, transform: "scale(0.5)" },
        { opacity: 0, transform: `scale(${isCrown ? 3 : 1.6})` },
      ],
      lands,
      420,
      "ease-out",
      "none"
    );
    return () => made.forEach((k) => k.cancel());
  }, [isReduced, pieces, way]);

  useEffect(() => {
    if (isReduced) return;
    const timer = window.setTimeout(
      () => playSound(way === "crown" ? "warlord" : "stamp"),
      BADGE_LANDS_MS
    );
    return () => window.clearTimeout(timer);
  }, [isReduced, way]);

  // The music's fanfare, on the beat after the badge lands.
  useEffect(() => {
    const timer = window.setTimeout(
      () => cueScore({ kind: "promotion", isCrown: way === "crown" }),
      isReduced ? 0 : BADGE_LANDS_MS
    );
    return () => window.clearTimeout(timer);
  }, [isReduced, way]);

  const fill = "absolute inset-0 size-full";
  return (
    <div ref={root} data-way={way} className="relative size-full">
      <div data-part="badge" className={fill}>
        <RankBadge rank={to} isLabelled className="size-full" />
      </div>
      <div
        aria-hidden="true"
        data-testid="hp-promotion"
        className="pointer-events-none absolute inset-0"
      >
        <div data-part="old" className={`${fill} opacity-0`}>
          <RankBadge rank={from} className="size-full" />
        </div>
        {pieces.map(({ clip }) => (
          <div
            key={clip}
            data-part="piece"
            // The cut is worked out, so it can't be a class.
            style={{ clipPath: clip }}
            className={`${fill} opacity-0`}
          >
            <RankBadge rank={to} className="size-full" />
          </div>
        ))}
        {way === "echo" &&
          [0, 1, 2].map((i) => (
            <div key={i} data-part="echo" className={`${fill} opacity-0`}>
              <RankBadge rank={to} className="size-full" />
            </div>
          ))}
        {way === "scan" && (
          <div
            data-part="line"
            className="absolute inset-x-[-45%] h-0.5 bg-white opacity-0 shadow-[0_0_14px_3px_var(--hp-neon,#f2c14e)]"
          />
        )}
        <div
          data-part="flash"
          className="absolute inset-[-20%] rounded-full bg-[radial-gradient(circle,#fff_0%,rgba(255,255,255,.4)_30%,transparent_68%)] opacity-0"
        />
        {Array.from({ length: SPARKS }, (_, i) => (
          <span
            key={i}
            data-part="spark"
            className="absolute top-1/2 left-1/2 -mt-px h-0.5 w-5 origin-left bg-[var(--hp-neon,#f2c14e)] opacity-0"
          />
        ))}
      </div>
    </div>
  );
}
