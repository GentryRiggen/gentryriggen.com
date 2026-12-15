import { DISPLAY } from "../styles";
import type { Fx } from "./fx";
import MechCard from "./MechCard";

interface FxLayerProps {
  fx: Fx[];
  isEnemy?: boolean;
}

/** The two halves a wrecked card breaks into. */
const HALVES = [
  "hp-break-left [clip-path:polygon(0_0,62%_0,38%_100%,0_100%)]",
  "hp-break-right [clip-path:polygon(62%_0,100%_0,100%_100%,38%_100%)]",
];

/** A hit's number, bigger the harder it lands. */
const NUMBER_SIZE = {
  1: "text-3xl hp-big:text-4xl",
  2: "text-5xl hp-big:text-6xl",
  3: "text-6xl hp-big:text-7xl",
} as const;

/**
 * Floating damage (and repair) numbers, wrecked cards breaking in two,
 * scans, and the orders' shells, bursts and charges.
 */
export default function FxLayer({ fx, isEnemy = false }: FxLayerProps) {
  if (fx.length === 0) return null;
  return (
    <>
      {fx.map((f) => {
        if (f.kind === "destroy") {
          return (
            <span
              key={f.id}
              className="pointer-events-none absolute inset-0 z-10"
            >
              {/* It cracks across the middle and the halves fall away. */}
              {HALVES.map((half) => (
                <span key={half} className={`absolute inset-0 block ${half}`}>
                  <MechCard unit={f.unit} hull={0} isEnemy={isEnemy} />
                </span>
              ))}
            </span>
          );
        }
        if (f.kind === "scan") {
          return (
            <span
              key={f.id}
              className="hp-scan pointer-events-none absolute inset-0 z-10 rounded-xl bg-[#7dd3fc]/25 ring-2 ring-[#7dd3fc]"
            />
          );
        }
        if (f.kind === "shell") {
          // A shell streaks down and bursts.
          return (
            <span
              key={f.id}
              className="pointer-events-none absolute inset-0 z-10 overflow-visible"
            >
              <span className="hp-shell absolute top-0 left-1/2 block h-7 w-1.5 -translate-x-1/2 rounded-full bg-gradient-to-b from-transparent to-[#ffc145]" />
              <span className="hp-burst absolute top-1/2 left-1/2 block size-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,#fff7d6_0%,#f59e0b_45%,transparent_70%)]" />
            </span>
          );
        }
        if (f.kind === "emp") {
          return (
            <span
              key={f.id}
              className="hp-emp pointer-events-none absolute inset-0 z-10 rounded-xl ring-4 ring-[#7dd3fc] bg-[#7dd3fc]/20"
            />
          );
        }
        if (f.kind === "charge") {
          return (
            <span
              key={f.id}
              className="hp-scan pointer-events-none absolute inset-0 z-10 rounded-xl bg-[#ffc145]/25 ring-2 ring-[#ffc145]"
            />
          );
        }
        if (f.kind === "heal") {
          return (
            <span
              key={f.id}
              className={`${DISPLAY} hp-float pointer-events-none absolute inset-x-0 top-1/4 z-20 text-center text-3xl font-bold text-[#86efac] [-webkit-text-stroke:1.5px_#052e16]`}
            >
              +{f.amount}
            </span>
          );
        }
        if (f.kind === "hit") {
          return (
            <span
              key={f.id}
              className="pointer-events-none absolute inset-0 z-20 grid place-items-center"
            >
              {f.amount > 0 && (
                <span className="hp-hitflash absolute inset-0 rounded-xl bg-white" />
              )}
              <span
                className={`${DISPLAY} hp-number relative font-black text-white drop-shadow-[0_0_14px_#ff2d3d] [-webkit-text-stroke:2px_#d30f25] [paint-order:stroke] ${NUMBER_SIZE[f.weight]}`}
              >
                -{f.amount}
              </span>
            </span>
          );
        }
        return null;
      })}
    </>
  );
}
