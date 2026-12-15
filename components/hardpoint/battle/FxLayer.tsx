import { DISPLAY } from "../styles";
import type { Fx } from "./fx";
import MechCard from "./MechCard";

interface FxLayerProps {
  fx: Fx[];
  isEnemy?: boolean;
}

const NUMBER = `${DISPLAY} hp-float pointer-events-none absolute inset-x-0 top-1/4 z-20 text-center text-[42px] leading-none font-bold [text-shadow:0_0_10px_#000,0_0_3px_#000] sm:text-[54px]`;

/** The two halves a wrecked card breaks into. */
const HALVES = [
  "hp-break-left [clip-path:polygon(0_0,62%_0,38%_100%,0_100%)]",
  "hp-break-right [clip-path:polygon(62%_0,100%_0,100%_100%,38%_100%)]",
];

/** A hit's number, bigger the harder it lands. */
const NUMBER_SIZE = {
  1: "text-[42px] sm:text-[54px]",
  2: "text-[58px] sm:text-[76px]",
  3: "text-[72px] sm:text-[96px]",
} as const;

/**
 * Floating damage (and repair) numbers, wrecked cards breaking in two,
 * scans, and the orders' shells, bursts and charges: thin white light,
 * with its edge in the side's neon.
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
              className="hp-scan pointer-events-none absolute inset-0 z-10 rounded-[4px] border border-white bg-white/15"
            />
          );
        }
        if (f.kind === "shell") {
          // A streak of light comes down and rings where it lands.
          return (
            <span
              key={f.id}
              className="pointer-events-none absolute inset-0 z-10 overflow-visible"
            >
              <span className="hp-shell absolute top-0 left-1/2 block h-12 w-[2px] -translate-x-1/2 bg-white shadow-[0_0_10px_1px_#fff]" />
              <span className="hp-burst absolute top-1/2 left-1/2 block size-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-white/25 shadow-[0_0_24px_4px_rgba(255,255,255,.55)]" />
            </span>
          );
        }
        if (f.kind === "emp") {
          return (
            <span
              key={f.id}
              className="hp-emp pointer-events-none absolute inset-0 z-10 rounded-[4px] border border-white bg-white/15 shadow-[0_0_18px_rgba(255,255,255,.5)]"
            />
          );
        }
        if (f.kind === "charge") {
          return (
            <span
              key={f.id}
              className="hp-scan pointer-events-none absolute inset-0 z-10 rounded-[4px] shadow-[inset_0_0_22px_var(--hp-neon,#ffd400),0_0_0_1px_var(--hp-neon,#ffd400)]"
            />
          );
        }
        if (f.kind === "heal") {
          return (
            <span key={f.id} className={`${NUMBER} text-[#1dffb0]`}>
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
                <span className="hp-hitflash absolute inset-0 rounded-[4px] bg-white" />
              )}
              <span
                className={`${DISPLAY} hp-number relative leading-none font-bold text-[#ff1f5a] [text-shadow:0_0_14px_#000,0_0_4px_#000] ${NUMBER_SIZE[f.weight]}`}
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
