import { DISPLAY } from "../styles";
import type { Fx } from "./fx";
import MechCard from "./MechCard";

interface FxLayerProps {
  fx: Fx[];
  isEnemy?: boolean;
}

/** Spark offsets, as CSS variables the hp-spark keyframes read. */
const SPARKS = [
  "[--hp-dx:-34px] [--hp-dy:-28px]",
  "[--hp-dx:30px] [--hp-dy:-34px]",
  "[--hp-dx:-40px] [--hp-dy:10px]",
  "[--hp-dx:38px] [--hp-dy:14px]",
  "[--hp-dx:3px] [--hp-dy:-44px]",
  "[--hp-dx:-10px] [--hp-dy:34px]",
  "[--hp-dx:22px] [--hp-dy:32px]",
  "[--hp-dx:-20px] [--hp-dy:-46px]",
];

const NUMBER = `${DISPLAY} hp-float pointer-events-none absolute inset-x-0 top-1/4 z-20 text-center text-[42px] leading-none font-bold [text-shadow:0_0_10px_#000,0_0_3px_#000] sm:text-[54px]`;

/**
 * Floating damage (and repair) numbers, destroyed-mech ghosts, sparks,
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
              <span className="hp-collapse absolute inset-0 block">
                <MechCard unit={f.unit} hull={0} isEnemy={isEnemy} />
              </span>
              {SPARKS.map((offset) => (
                <span
                  key={offset}
                  className={`hp-spark absolute top-1/2 left-1/2 block size-[3px] bg-white shadow-[0_0_8px_2px_var(--hp-neon,#ffd400)] ${offset}`}
                />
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
            <span key={f.id} className={`${NUMBER} text-[#ff1f5a]`}>
              -{f.amount}
            </span>
          );
        }
        return null;
      })}
    </>
  );
}
