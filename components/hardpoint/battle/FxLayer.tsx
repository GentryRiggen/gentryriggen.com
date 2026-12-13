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

/** Floating damage numbers, destroyed-mech ghosts, sparks and scans. */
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
                  className={`hp-spark absolute top-1/2 left-1/2 block size-2 rounded-full bg-[#ffc145] shadow-[0_0_8px_#f59e0b] ${offset}`}
                />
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
        if (f.kind === "hit") {
          return (
            <span
              key={f.id}
              className={`${DISPLAY} hp-float pointer-events-none absolute inset-x-0 top-1/4 z-20 text-center text-3xl font-bold text-[#ef4444] [-webkit-text-stroke:1.5px_#1a0505]`}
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
