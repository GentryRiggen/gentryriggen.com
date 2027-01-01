"use client";

import { useEffect, useRef } from "react";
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
import type { Frames } from "./Hud";
import { DISPLAY, SHADE, TEXT } from "./style";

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
      if (l.kind === "secret") return "what-draught";
      if (l.kind === "slide") return "what-slide";
      return l.isLoud ? "what-creaky" : "what-stairs";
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
      return "what-home";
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
  cue: HouseCue;
  frames: Frames;
}

/** Its name and what there is to know, written over it. */
export default function LookAt({ hit, cue, frames }: LookAtProps) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const v = { x: 0, y: 0, z: 0 };
    const onFrame: Parameters<Frames["add"]>[0] = (g) => {
      const o = box.current;
      if (!o) return;
      if (hit.on === "pocket") {
        // It is at the bottom of the screen, and so is its name.
        const { width: w, height: h } = g.eye;
        const up = w < 640 ? 196 : h < 500 ? 70 : 92;
        o.style.transform = `translate3d(${((w - o.offsetWidth) / 2).toFixed(1)}px,${(h - up - o.offsetHeight).toFixed(1)}px,0)`;
        o.style.visibility = "visible";
        return;
      }
      topOf(hit, g.round, v);
      const a = g.eye.toScreen(v.x, v.y, v.z);
      const { width: w, height: h } = g.eye;
      // Out of the picture: then it isn't said of anything.
      if (a.x < -20 || a.x > w + 20 || a.y < -40 || a.y > h + 60) {
        o.style.visibility = "hidden";
        return;
      }
      const half = o.offsetWidth / 2 + 10;
      const x = Math.max(half, Math.min(w - half, a.x));
      // Over it, or under the top of the screen if there is no room.
      const y = Math.max(o.offsetHeight + 12, a.y - 12);
      o.style.transform = `translate3d(${(x - o.offsetWidth / 2).toFixed(1)}px,${(y - o.offsetHeight).toFixed(1)}px,0)`;
      o.style.visibility = "visible";
    };
    frames.add(onFrame);
    return () => void frames.delete(onFrame);
  }, [frames, hit]);
  const line = SCRIPT[cue][0];
  const cut = line.indexOf(". ") + 1;
  return (
    <div
      ref={box}
      data-testid="look-at"
      className="pointer-events-none invisible absolute top-0 left-0 w-max max-w-[min(15rem,70vw)] text-center"
    >
      <p
        className={`text-3xl leading-none text-balance text-[#ffe3ad] short:text-2xl ${DISPLAY} ${SHADE}`}
      >
        {line.slice(0, cut - 1)}
      </p>
      <p
        className={`pt-1 text-base leading-snug text-balance text-[#fbf0d9] short:text-sm ${TEXT} ${SHADE}`}
      >
        {line.slice(cut + 1)}
      </p>
    </div>
  );
}
