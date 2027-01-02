"use client";

import { useLayoutEffect, useRef } from "react";
import { HOUSE_WORDS } from "@/lib/tattletale/voice/aboard";
import { type HouseCue, SCRIPT } from "@/lib/tattletale/voice/script";
import { KINDS } from "@/lib/tattletale/kinds";
import { BALL } from "@/lib/tattletale/kid";
import type { Round } from "@/lib/tattletale/types";
import type { Hit } from "../engine/hands";
import {
  bodyPoint,
  floorY,
  kidPoint,
  linkPoint,
  thingPoint,
} from "../engine/layout";
import { at, type Frames } from "./Hud";
import { GLOW } from "./style";

/** What to say about it; null: there is nothing to say about a bit of floor. */
export function cueFor(hit: Hit, r: Round): HouseCue | null {
  switch (hit.on) {
    case "thing": {
      const t = r.things.find((o) => o.key === hit.key);
      return t ? `what-${t.kind}` : null;
    }
    case "spot": {
      const s = r.house.spots.find((o) => o.id === hit.id)!;
      return `what-spot-${s.kind}`;
    }
    case "link": {
      const l = r.house.links.find((o) => o.id === hit.id)!;
      if (l.kind === "secret") return HOUSE_WORDS[r.house.id].secret;
      if (l.kind === "slide") return "what-slide";
      return l.isLoud ? HOUSE_WORDS[r.house.id].creaky : "what-stairs";
    }
    case "pocket":
      return `what-${hit.kind}`;
    case "self":
      return "what-you";
    case "gran":
      return "what-gran";
    case "dog":
      return "what-dog";
    case "ball":
      return "what-ball";
    case "toy":
      return "what-toy";
    case "spill":
      return `what-${hit.kind}`;
    case "clock":
      return HOUSE_WORDS[r.house.id].home;
    default:
      return null;
  }
}

/** The top of it, in the house. */
function topOf(hit: Hit, r: Round, v: { x: number; y: number; z: number }) {
  const set = (x: number, y: number, z: number) =>
    Object.assign(v, { x, y, z });
  const { house, kid, gran, dog, ball, toy } = r;
  if (hit.on === "thing") {
    const t = r.things.find((o) => o.key === hit.key)!;
    thingPoint(house, t, v);
    v.y += KINDS[t.kind].tall;
  } else if (hit.on === "spot") {
    const s = house.spots.find((o) => o.id === hit.id)!;
    set(s.x, floorY(s.f) + (s.most ?? 1.9), -0.9);
  } else if (hit.on === "link") {
    const l = house.links.find((o) => o.id === hit.id)!;
    if (l.kind === "secret") {
      const end = Math.abs(l.a.f - kid.at.f) <= 1 ? l.a : l.b;
      set(end.x, floorY(end.f) + 1.9, -1);
    } else {
      linkPoint(l, 0.5, v);
      v.y += 0.9;
    }
  } else if (hit.on === "self") {
    kidPoint(r, v);
    v.y += kid.as ? KINDS[kid.as].tall : 1.2;
  } else if (hit.on === "gran") {
    bodyPoint(house, gran.at, v);
    v.y += 2;
  } else if (hit.on === "dog" && dog) {
    bodyPoint(house, dog.at, v);
    v.y += 0.8;
  } else if (hit.on === "ball" && ball && kid.carrying !== BALL)
    set(ball.x, floorY(ball.f) + 0.4, 0.1);
  else if (hit.on === "toy") set(toy.x, floorY(toy.f) + 0.4, 0.2);
  else if (hit.on === "spill") {
    const s = r.spills.find((o) => o.kind === hit.kind)!;
    set(s.x, floorY(s.f) + 0.3, 0.5);
  } else set(house.clock.x, floorY(house.clock.f) + 2.2, -1);
}

interface LookAtProps {
  hit: Hit;
  frames: Frames;
}

/** A mark over what you tapped. What there is to say of it is in the words. */
export default function LookAt({ hit, frames }: LookAtProps) {
  const mark = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const v = { x: 0, y: 0, z: 0 };
    const onFrame: Parameters<Frames["add"]>[0] = (g) => {
      const o = mark.current;
      // One of the ten is at the bottom, next to its name already.
      if (!o || hit.on === "pocket") return;
      topOf(hit, g.round, v);
      const a = g.eye.toScreen(v.x, v.y, v.z);
      const isOut =
        a.x < 0 || a.x > g.eye.width || a.y < 30 || a.y > g.eye.height;
      o.style.visibility = isOut ? "hidden" : "visible";
      at(o, a.x, a.y - 4);
    };
    frames.add(onFrame);
    return () => void frames.delete(onFrame);
  }, [frames, hit]);
  return (
    <div
      ref={mark}
      data-testid="look-at"
      className="pointer-events-none invisible absolute top-0 left-0"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className={`tattle-mark absolute -top-5 -left-3 size-6 fill-none stroke-[#ffdc98] stroke-[3] [stroke-linecap:round] [stroke-linejoin:round] ${GLOW}`}
      >
        <path d="M5 9l7 7 7-7" />
      </svg>
    </div>
  );
}

/** Its name, and what there is to know. */
export function wordsOf(cue: HouseCue): { name: string; line: string } {
  const all = SCRIPT[cue][0];
  const cut = all.indexOf(". ") + 1;
  return { name: all.slice(0, cut - 1), line: all.slice(cut + 1) };
}
