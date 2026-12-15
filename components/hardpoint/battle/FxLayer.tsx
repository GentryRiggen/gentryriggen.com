import { DISPLAY } from "../styles";
import type { Fx } from "./fx";
import MechCard from "./MechCard";

interface FxLayerProps {
  fx: Fx[];
  isEnemy?: boolean;
}

/** Spark offsets, as CSS variables the hp-spark keyframes read. */
const SPARKS = [
  "[--hp-dx:-26px] [--hp-dy:-22px]",
  "[--hp-dx:24px] [--hp-dy:-26px]",
  "[--hp-dx:-30px] [--hp-dy:8px]",
  "[--hp-dx:28px] [--hp-dy:12px]",
  "[--hp-dx:2px] [--hp-dy:-34px]",
  "[--hp-dx:-8px] [--hp-dy:26px]",
];

/**
 * Floating damage (and repair) numbers, destroyed-mech ghosts, sparks,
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
              <span className="hp-collapse absolute inset-0 block">
                <MechCard unit={f.unit} hull={0} isEnemy={isEnemy} />
              </span>
              {SPARKS.map((offset) => (
                <span
                  key={offset}
                  className={`hp-spark absolute top-1/2 left-1/2 block size-2 rounded-full bg-[#ffd400] shadow-[0_0_8px_#ffd400] ${offset}`}
                />
              ))}
            </span>
          );
        }
        if (f.kind === "scan") {
          return (
            <span
              key={f.id}
              className="hp-scan pointer-events-none absolute inset-0 z-10 rounded-[4px] bg-[#dfe6f2]/25 ring-2 ring-[#dfe6f2]"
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
              <span className="hp-shell absolute top-0 left-1/2 block h-7 w-1.5 -translate-x-1/2 rounded-full bg-gradient-to-b from-transparent to-[#ffd400]" />
              <span className="hp-burst absolute top-1/2 left-1/2 block size-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,#fff7d6_0%,#f59e0b_45%,transparent_70%)]" />
            </span>
          );
        }
        if (f.kind === "emp") {
          return (
            <span
              key={f.id}
              className="hp-emp pointer-events-none absolute inset-0 z-10 rounded-[4px] ring-1 ring-[#dfe6f2] bg-[#dfe6f2]/20"
            />
          );
        }
        if (f.kind === "charge") {
          return (
            <span
              key={f.id}
              className="hp-scan pointer-events-none absolute inset-0 z-10 rounded-[4px] bg-[#ffd400]/25 ring-2 ring-[#ffd400]"
            />
          );
        }
        if (f.kind === "heal") {
          return (
            <span
              key={f.id}
              className={`${DISPLAY} hp-float pointer-events-none absolute inset-x-0 top-1/4 z-20 text-center text-3xl font-bold text-[#1dffb0] [-webkit-text-stroke:1.5px_#052e16]`}
            >
              +{f.amount}
            </span>
          );
        }
        if (f.kind === "hit") {
          return (
            <span
              key={f.id}
              className={`${DISPLAY} hp-float pointer-events-none absolute inset-x-0 top-1/4 z-20 text-center text-3xl font-bold text-[#ff1f5a] [-webkit-text-stroke:1.5px_#1a0505]`}
            >
              -{f.amount}
            </span>
          );
        }
        return null;
      })}
    </>
  );
}
