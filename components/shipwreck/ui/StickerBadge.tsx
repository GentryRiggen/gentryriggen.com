"use client";

import { useId, type ReactNode } from "react";
import { getShip } from "@/lib/shipwreck/ships";
import {
  defaultLivery,
  liveryOfSpec,
  type ShipSpec,
} from "@/lib/shipwreck/ships/types";
import type { Sticker } from "@/lib/shipwreck/stickers";
import Icon, { type IconName } from "./Icon";
import ShipPicture from "./ShipPicture";

/**
 * One sticker: a bold die-cut badge with a white border, a bright face in
 * its kind's colours, the ship's own side picture in her livery's colours
 * (hull and funnels) and a short label on a ribbon. Unearned, it is a grey
 * dashed outline of the same shape with a faint ship, so the page shows
 * where it will go.
 */

type Shape = "circle" | "square" | "shield" | "burst" | "hexagon";

/** Each kind's shape, colours (face light → edge) and icon. */
const LOOK: Record<
  Sticker["kind"],
  { shape: Shape; from: string; to: string; icon: IconName }
> = {
  story: { shape: "circle", from: "#bae6fd", to: "#0284c7", icon: "clock" },
  movie: {
    shape: "square",
    from: "#ddd6fe",
    to: "#7c3aed",
    icon: "cinematic",
  },
  whatif: { shape: "shield", from: "#bbf7d0", to: "#16a34a", icon: "afloat" },
  stars: { shape: "burst", from: "#fef08a", to: "#f59e0b", icon: "star" },
  finds: { shape: "hexagon", from: "#a5f3fc", to: "#0891b2", icon: "dive" },
  walk: { shape: "circle", from: "#fed7aa", to: "#ea580c", icon: "walk" },
  name: { shape: "square", from: "#fbcfe8", to: "#db2777", icon: "pencil" },
  crash: { shape: "burst", from: "#fecaca", to: "#dc2626", icon: "collision" },
  "ten-finds": {
    shape: "hexagon",
    from: "#a5f3fc",
    to: "#0e7490",
    icon: "dive",
  },
  "ten-sunk": {
    shape: "shield",
    from: "#c7d2fe",
    to: "#4338ca",
    icon: "wreck",
  },
  "every-era": {
    shape: "circle",
    from: "#fde68a",
    to: "#b45309",
    icon: "clock",
  },
  "every-ending": {
    shape: "burst",
    from: "#f5d0fe",
    to: "#a21caf",
    icon: "star",
  },
};

/** The shapes, in a 100 × 100 box with room for the border. */
const SHAPES: Record<Shape, string> = {
  circle: "M50 6a44 44 0 1 1 0 88a44 44 0 1 1 0-88z",
  square:
    "M22 7h56a15 15 0 0 1 15 15v56a15 15 0 0 1-15 15H22A15 15 0 0 1 7 78V22A15 15 0 0 1 22 7z",
  shield: "M50 5l38 12v30c0 25-17 40-38 48C29 87 12 72 12 47V17z",
  burst: burstPath(14, 45, 37),
  hexagon: "M50 5l39 22.5v45L50 95 11 72.5v-45z",
};

/** A many-pointed rosette, `n` points between radii `r1` and `r0`. */
function burstPath(n: number, r1: number, r0: number): string {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? r1 : r0;
    const a = (Math.PI * i) / n - Math.PI / 2;
    pts.push(
      `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`
    );
  }
  return `M${pts.join("L")}Z`;
}

/** Stickers with a face and a picture of their own (`STORY_LABEL`,
 *  `SAVED_WORDS`). */
const OWN_ART: Partial<
  Record<string, { from: string; to: string; art: () => ReactNode }>
> = {
  "felicity:story": { from: "#fef08a", to: "#ea580c", art: ToastedCar },
  "revenge:story": { from: "#fde68a", to: "#c2410c", art: BlackFlag },
  "icecream:story": { from: "#bae6fd", to: "#f472b6", art: MeltingCone },
  "arabia:story": { from: "#bae6fd", to: "#92400e", art: TreeThrough },
  "winterhaven:story": { from: "#a7f3d0", to: "#0f766e", art: LastGlug },
  "tokio:story": { from: "#7dd3fc", to: "#0369a1", art: SurfingOctopus },
  "winterhaven:whatif": { from: "#fef9c3", to: "#16a34a", art: GoldDollar },
};

/** A toy octopus riding a toy brick over a wave. */
export function SurfingOctopus() {
  return (
    <svg viewBox="0 0 64 44" className="h-auto w-full overflow-visible">
      <g stroke="#0f172a" strokeWidth="2" strokeLinejoin="round">
        <g transform="rotate(-7 32 32)">
          <path d="M14 28h7v-3h7v3h8v-3h7v3h7v9H14z" fill="#facc15" />
          <path
            d="M20 26c-7 1-9-4-7-8M24 27c-3 1-5 3-9 2M40 27c3 1 5 3 9 2M44 26c7 1 9-4 7-8"
            fill="none"
            stroke="#db2777"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M20 27c-1-6-2-9-1-14C20 4 26 1 32 1s12 3 13 12c1 5 0 8-1 14-4 2-20 2-24 0z"
            fill="#ec4899"
          />
        </g>
      </g>
      <g transform="rotate(-7 32 32)">
        <circle cx="27" cy="13" r="3.6" fill="#fff" />
        <circle cx="37" cy="13" r="3.6" fill="#fff" />
        <circle cx="28" cy="13.6" r="1.8" fill="#0f172a" />
        <circle cx="38" cy="13.6" r="1.8" fill="#0f172a" />
        <path
          d="M28 20c2 2.4 6 2.4 8 0"
          fill="none"
          stroke="#0f172a"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
      <path
        d="M2 40c5-5 9-5 14-1s10 4 15 0 10-4 15 0 10 4 16-1v6H2z"
        fill="#e0f2fe"
      />
    </svg>
  );
}

/** A little boat's bow going under, bubbles and one wet dollar. */
function LastGlug() {
  return (
    <svg viewBox="0 0 64 44" className="h-auto w-full overflow-visible">
      <path
        d="M22 34L33 4c1-3 4-3 5 0l7 30z"
        fill="#f8fafc"
        stroke="#0f172a"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M28 27l3-9h6l2 9z" fill="#0f172a" />
      <path
        d="M2 33q5-5 10 0t10 0 10 0 10 0 10 0 10 0v11H2z"
        fill="#14b8a6"
        stroke="#0f766e"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <g fill="#ecfeff" stroke="#0f766e" strokeWidth="1.5">
        <circle cx="13" cy="25" r="3.5" />
        <circle cx="8" cy="17" r="2.2" />
        <circle cx="17" cy="15" r="1.8" />
      </g>
      <g transform="rotate(-12 54 27)">
        <rect
          x="46"
          y="21"
          width="17"
          height="10"
          rx="1.5"
          fill="#86efac"
          stroke="#166534"
          strokeWidth="1.6"
        />
        <text
          x="54.5"
          y="29"
          textAnchor="middle"
          fontSize="8"
          fontWeight="800"
          fill="#166534"
        >
          $1
        </text>
      </g>
    </svg>
  );
}

/** A big gold dollar, "Worth every penny" round its rim. */
function GoldDollar() {
  const rim = useId();
  return (
    <svg viewBox="0 0 64 60" className="h-auto w-full overflow-visible">
      <defs>
        <path id={`${rim}t`} d="M9.5 30a22.5 22.5 0 0 1 45 0" />
        <path id={`${rim}b`} d="M5 30a27 27 0 0 0 54 0" />
      </defs>
      <circle
        cx="32"
        cy="30"
        r="29"
        fill="#fbbf24"
        stroke="#92400e"
        strokeWidth="2"
      />
      <circle
        cx="32"
        cy="30"
        r="17.5"
        fill="#fde68a"
        stroke="#b45309"
        strokeWidth="1.5"
      />
      <text
        x="32"
        y="38"
        textAnchor="middle"
        fontSize="22"
        fontWeight="900"
        fill="#92400e"
      >
        $1
      </text>
      <g fontSize="8" fontWeight="900" fill="#78350f" textAnchor="middle">
        <text>
          <textPath href={`#${rim}t`} startOffset="50%">
            WORTH EVERY
          </textPath>
        </text>
        <text>
          <textPath href={`#${rim}b`} startOffset="50%">
            PENNY
          </textPath>
        </text>
      </g>
    </svg>
  );
}

/** A cone with three scoops, melting, and very cold teeth. */
function MeltingCone() {
  return (
    <svg viewBox="0 0 64 44" className="h-auto w-full overflow-visible">
      <g stroke="#451a03" strokeWidth="1.500" strokeLinejoin="round">
        <path d="M8 27h48l-9 14H17z" fill="#d8984c" />
        <path
          d="M14 27l12 14M25 27l12 14M37 27l9 13M50 27L38 41M39 27L27 41M27 27l-10 12"
          fill="none"
          stroke="#a9662a"
        />
        <circle cx="17" cy="19" r="9" fill="#f77fa6" />
        <circle cx="47" cy="19" r="9" fill="#7fdcb0" />
        <circle cx="32" cy="15" r="12" fill="#5b3219" />
        <path
          d="M5 25c0-3 54-3 54 0 0 3-2 4-3 4s-2 5-4 5-2-5-4-5-3 1-5 1-2 7-4 7-2-7-4-7-4 0-6 0-2 4-4 4-2-4-4-4-3 6-5 6-2-6-4-6-7-1-7-5z"
          fill="#ff9cc8"
        />
        <circle cx="32" cy="2" r="4" fill="#e0243f" />
      </g>
      <circle cx="27.500" cy="13" r="2.800" fill="#fff" />
      <circle cx="36.500" cy="13" r="2.800" fill="#fff" />
      <circle cx="28" cy="13.500" r="1.400" fill="#0f172a" />
      <circle cx="36" cy="13.500" r="1.400" fill="#0f172a" />
      <path
        d="M27 19.500h10v3H27zM30.300 19.500v3M33.700 19.500v3"
        fill="#fff"
        stroke="#0f172a"
        strokeWidth="0.800"
      />
    </svg>
  );
}

/** A white steamboat with a tree right through her. */
function TreeThrough() {
  return (
    <svg viewBox="0 0 64 44" className="h-auto w-full overflow-visible">
      <g stroke="#451a03" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M22 4h4v14h-4zM31 4h4v14h-4z" fill="#1f2937" />
        <path d="M12 17h34v8H12z" fill="#fffbeb" />
        <path d="M8 25h42v7H8z" fill="#fef3c7" />
        <path d="M4 32h54l-5 8H9z" fill="#fff7ed" />
        <circle cx="20" cy="31" r="8.500" fill="#b91c1c" />
        <circle cx="20" cy="31" r="5.500" fill="#fde68a" />
      </g>
      <path
        d="M12.500 31h15M20 23.500v15M14.700 25.700l10.600 10.600M25.300 25.700L14.700 36.300"
        stroke="#7f1d1d"
        strokeWidth="1.500"
      />
      <path
        d="M62 43L45 12M50 21l-8-1M52 24l6-8"
        stroke="#451a03"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M62 43L45 12M50 21l-8-1M52 24l6-8"
        stroke="#92400e"
        strokeWidth="3.500"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** A plain skull on a black flag (ours: nobody drew her real one). */
function BlackFlag() {
  return (
    <svg viewBox="0 0 64 44" className="h-auto w-full overflow-visible">
      <path
        d="M8 2v42"
        stroke="#78350f"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M10 4c9-5 16 4 26 1s14-3 22 0v27c-8-3-12-3-22 0s-17-6-26-1z"
        fill="#111827"
        stroke="#030712"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M34 9c7 0 11 4 11 9 0 3-1 5-4 6v4H27v-4c-3-1-4-3-4-6 0-5 4-9 11-9z"
        fill="#f8fafc"
      />
      <g fill="#111827">
        <circle cx="29.5" cy="18.5" r="2.7" />
        <circle cx="38.5" cy="18.5" r="2.7" />
        <path d="M34 21l1.6 3h-3.2z" />
        <path d="M31 25.5h1v2.5h-1zM35.9 25.5h1v2.5h-1zM33.5 25.5h1v2.5h-1z" />
      </g>
    </svg>
  );
}

/** A very low, very fast, very burnt green car, smoking (no badge: ours). */
function ToastedCar() {
  return (
    <svg viewBox="0 0 64 40" className="h-auto w-full overflow-visible">
      <g
        fill="none"
        stroke="#475569"
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.75"
      >
        <path d="M18 12c-4-4 3-6 0-11" />
        <path d="M30 8c-4-4 3-6 0-11" />
        <path d="M43 12c-4-4 3-6 0-11" />
      </g>
      <path
        d="M3 31c0-6 3-9 10-10l11-7h13l14 8 10 4c2 1 1 5-1 5z"
        fill="#65a30d"
        stroke="#1a2e05"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M22 21l6-5h8l7 5z" fill="#0f172a" />
      <path
        d="M6 25l5 2 4-4 5 6 6-5 5 5 6-4 5 3 7-3 8 5-1 2H4z"
        fill="#1c1917"
      />
      <g fill="#0f172a" stroke="#78716c" strokeWidth="2">
        <circle cx="15" cy="32" r="5.5" />
        <circle cx="49" cy="32" r="5.5" />
      </g>
      <circle cx="58" cy="26.5" r="2" fill="#fbbf24" />
    </svg>
  );
}

const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;

/** Her default livery's hull and funnels (greys when she has none). */
export function shipColors(spec: ShipSpec): {
  hull: string;
  upper: string;
  funnel: string;
} {
  const look = liveryOfSpec(spec, defaultLivery(spec))?.look;
  return {
    hull: look ? hex(look.hull) : "#1f2937",
    upper: "#ffffff",
    funnel: look ? hex(look.funnel) : "#e0a85a",
  };
}

interface StickerBadgeProps {
  sticker: Sticker;
  earned: boolean;
  /** Its size (a square). */
  className?: string;
  /** Leave the ribbon's label out (the toast says it below). */
  noLabel?: boolean;
}

export default function StickerBadge({
  sticker,
  earned,
  className = "w-28",
  noLabel = false,
}: StickerBadgeProps) {
  const gradient = useId();
  const special = OWN_ART[sticker.id];
  const look = { ...LOOK[sticker.kind], ...special };
  const spec = sticker.ship ? getShip(sticker.ship) : null;
  return (
    <span
      aria-hidden="true"
      data-testid={`shipwreck-sticker-art-${sticker.id}`}
      className={`relative block aspect-square shrink-0 ${className}`}
    >
      <svg
        viewBox="0 0 100 100"
        className={`absolute inset-0 size-full overflow-visible ${
          earned ? "drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]" : ""
        }`}
      >
        <defs>
          <radialGradient id={gradient} cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor={look.from} />
            <stop offset="55%" stopColor={look.from} />
            <stop offset="100%" stopColor={look.to} />
          </radialGradient>
        </defs>
        <path
          d={SHAPES[look.shape]}
          fill={earned ? `url(#${gradient})` : "rgba(148,163,184,0.12)"}
          stroke={earned ? "#ffffff" : "#94a3b8"}
          strokeWidth={earned ? 6 : 2.5}
          strokeDasharray={earned ? undefined : "6 5"}
          strokeLinejoin="round"
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center gap-[6%] px-[20%] pb-[16%] pt-[12%]">
        {special ? (
          <span className={earned ? "w-[92%]" : "w-[92%] opacity-30 grayscale"}>
            {special.art()}
          </span>
        ) : (
          <span
            className={`grid aspect-square w-[34%] place-items-center rounded-full ${
              earned
                ? "bg-white text-slate-900 shadow-sm shadow-black/30"
                : "border-2 border-dashed border-slate-400/70 text-slate-400"
            }`}
          >
            <Icon
              name={look.icon}
              className={`size-[70%] ${
                earned && look.icon === "star" ? "fill-amber-300" : ""
              }`}
            />
          </span>
        )}
        {spec && (
          <span className={earned ? "" : "opacity-30 grayscale"}>
            <ShipPicture
              spec={spec}
              colors={shipColors(spec)}
              className="h-auto max-h-8 w-full"
            />
          </span>
        )}
      </span>
      {!noLabel && (
        <span
          className={`absolute inset-x-0 bottom-[2%] mx-auto w-fit max-w-full truncate rounded-full px-2 py-0.5 text-center text-sm font-extrabold leading-tight ${
            earned
              ? "bg-white text-slate-900 shadow-md shadow-black/30"
              : "border border-dashed border-slate-400 bg-white/70 text-slate-500"
          }`}
        >
          {sticker.label}
        </span>
      )}
    </span>
  );
}
