"use client";

import { useEffect } from "react";
import { playSound } from "../audio/sound";

/** Where each shard flies, as the hp-debris keyframes' variables. */
const DEBRIS = [
  "[--hp-dx:-120px] [--hp-dy:-50px] [--hp-r:-200deg] h-px w-6 bg-white",
  "[--hp-dx:105px] [--hp-dy:-70px] [--hp-r:160deg] h-px w-5 bg-white",
  "[--hp-dx:-80px] [--hp-dy:75px] [--hp-r:220deg] h-px w-4 bg-white",
  "[--hp-dx:140px] [--hp-dy:45px] [--hp-r:-140deg] h-px w-6 bg-white",
  "[--hp-dx:25px] [--hp-dy:-100px] [--hp-r:260deg] h-px w-4 bg-white",
  "[--hp-dx:-150px] [--hp-dy:12px] [--hp-r:120deg] h-px w-5 bg-white",
  "[--hp-dx:60px] [--hp-dy:95px] [--hp-r:-240deg] h-px w-4 bg-white",
  "[--hp-dx:-25px] [--hp-dy:-90px] [--hp-r:180deg] h-px w-3 bg-white",
];

const SPARKS = [
  "[--hp-dx:-50px] [--hp-dy:-50px]",
  "[--hp-dx:60px] [--hp-dy:-40px]",
  "[--hp-dx:-70px] [--hp-dy:30px]",
  "[--hp-dx:70px] [--hp-dy:45px]",
  "[--hp-dx:0px] [--hp-dy:-65px]",
  "[--hp-dx:15px] [--hp-dy:60px]",
  "[--hp-dx:-95px] [--hp-dy:-10px]",
  "[--hp-dx:100px] [--hp-dy:-5px]",
];

/**
 * Their Command Walker goes up: a flash of white light with its neon round
 * it, shards and sparks flying off the bar. Reduced motion keeps only a fading glow (the CSS).
 */
export default function WalkerBlast({ isBig = false }: { isBig?: boolean }) {
  useEffect(() => {
    playSound("boom");
  }, []);
  return (
    <span
      aria-hidden="true"
      data-testid="hp-walker-blast"
      className="pointer-events-none absolute inset-0 z-30 overflow-visible"
    >
      <span
        className={`hp-blast absolute top-1/2 left-1/2 block -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_50px_20px_#fff,0_0_120px_60px_var(--hp-neon,#ffd400)] ${
          isBig ? "size-28" : "size-20"
        }`}
      />
      {DEBRIS.map((d) => (
        <span
          key={d}
          className={`hp-debris absolute top-1/2 left-1/2 block ${d}`}
        />
      ))}
      {SPARKS.map((s) => (
        <span
          key={s}
          className={`hp-debris absolute top-1/2 left-1/2 block size-[3px] bg-white shadow-[0_0_10px_3px_var(--hp-neon,#ffd400)] [--hp-r:0deg] ${s}`}
        />
      ))}
    </span>
  );
}
