import type { CardFaction } from "@/lib/hardpoint/battle/types";
import type { Weight } from "./looks";

/**
 * Knocks and jolts on real elements, through the Web Animations API so a
 * second hit restarts the first (a CSS class would not). Callers skip these
 * under reduced motion.
 */
function animate(
  el: Element | null | undefined,
  frames: Keyframe[],
  options: KeyframeAnimationOptions
): void {
  // jsdom (and a very old browser) has no element.animate.
  if (!el || typeof el.animate !== "function") return;
  el.animate(frames, options);
}

/** A card knocked back along the shot, then settling. */
export function knock(
  el: Element | null | undefined,
  angle: number,
  w: Weight
): void {
  const d = [0, 5, 10, 17][w];
  const x = Math.cos(angle) * d;
  const y = Math.sin(angle) * d;
  const twist = [0, 1, 2.2, 4][w] * (x < 0 ? -1 : 1);
  animate(
    el,
    [
      { transform: "none" },
      {
        transform: `translate(${x}px, ${y}px) rotate(${twist}deg)`,
        offset: 0.14,
        easing: "cubic-bezier(.2,.8,.3,1)",
      },
      {
        transform: `translate(${-x * 0.35}px, ${-y * 0.35}px) rotate(${-twist * 0.4}deg)`,
        offset: 0.5,
      },
      { transform: "none" },
    ],
    { duration: 220 + w * 90, easing: "ease-out" }
  );
}

/** The shooter's kick, away from its shot. */
export function recoil(el: Element | null | undefined, angle: number): void {
  const x = -Math.cos(angle) * 9;
  const y = -Math.sin(angle) * 9;
  animate(
    el,
    [
      { transform: "none" },
      { transform: `translate(${x}px, ${y}px)`, offset: 0.18 },
      { transform: "none" },
    ],
    { duration: 260, easing: "ease-out" }
  );
}

/** The whole board taking a hit. */
export function jolt(el: Element | null | undefined, w: Weight): void {
  if (w === 1) return;
  const d = w === 2 ? 3 : 8;
  animate(
    el,
    [0, -1, 0.8, -0.5, 0.25, 0].map((k, i) => ({
      transform: `translate(${(i % 2 ? 1 : -1) * k * d}px, ${k * d * 0.8}px)`,
    })),
    { duration: w === 2 ? 220 : 380, easing: "linear" }
  );
}

/** The last blow: the board leans in on it, slowly. */
export function leanIn(el: HTMLElement | null, x: number, y: number): void {
  if (!el) return;
  el.style.transformOrigin = `${x}px ${y}px`;
  animate(
    el,
    [
      { transform: "none" },
      { transform: "scale(1.07)", offset: 0.25, easing: "ease-out" },
      { transform: "scale(1.09)", offset: 0.8 },
      { transform: "none" },
    ],
    { duration: 1300, easing: "ease-in-out" }
  );
}

/**
 * A card landing, each side in its faction's way (0.56.0): slammed down,
 * skidding in sideways, coming up out of the dark, or dropped from a great
 * height. All of them hit at the same moment.
 */
export function slamDown(
  el: Element | null | undefined,
  isHeavy: boolean,
  faction: CardFaction = "neutral"
): void {
  const k = isHeavy ? 1.3 : 1;
  const frames: Readonly<Record<CardFaction, Keyframe[]>> = {
    brass: [
      {
        transform: `scale(${isHeavy ? 1.7 : 1.45}) translateY(-18px)`,
        opacity: 0.2,
        easing: "cubic-bezier(.7,0,.95,.35)",
      },
      { transform: "scale(1.06, .86)", opacity: 1, offset: 0.55 },
      { transform: "scale(.99, 1.03)", offset: 0.78 },
      { transform: "none", opacity: 1 },
    ],
    rattlers: [
      {
        transform: `translateX(${-90 * k}px) skewX(-24deg)`,
        opacity: 0.1,
        easing: "cubic-bezier(.2,.4,.6,1)",
      },
      {
        transform: "translateX(12px) skewX(13deg) rotate(3deg)",
        opacity: 1,
        offset: 0.55,
      },
      { transform: "translateX(-4px) skewX(-4deg)", offset: 0.8 },
      { transform: "none", opacity: 1 },
    ],
    quiet: [
      {
        transform: "scale(.82)",
        opacity: 0,
        filter: "brightness(.2) blur(7px)",
        easing: "ease-in",
      },
      {
        transform: "scale(1.03)",
        opacity: 0.8,
        filter: "brightness(2.2) blur(1px)",
        offset: 0.55,
      },
      { transform: "none", opacity: 1, filter: "none" },
    ],
    overwatch: [
      {
        transform: `translateY(${-150 * k}px) scale(.62, 1.35)`,
        opacity: 0.3,
        filter: "brightness(3)",
        easing: "cubic-bezier(.7,0,1,.6)",
      },
      {
        transform: "scale(1.09, .9)",
        opacity: 1,
        filter: "brightness(2)",
        offset: 0.55,
      },
      { transform: "none", opacity: 1, filter: "none" },
    ],
    neutral: [
      {
        transform: `scale(${isHeavy ? 1.55 : 1.35}) translateY(-14px)`,
        opacity: 0.2,
        easing: "cubic-bezier(.6,0,.9,.4)",
      },
      { transform: "scale(.94)", opacity: 1, offset: 0.55 },
      { transform: "scale(1.02)", offset: 0.78 },
      { transform: "none", opacity: 1 },
    ],
  };
  animate(el, frames[faction], { duration: isHeavy ? 360 : 280 });
}
