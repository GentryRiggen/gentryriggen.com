"use client";

import { useEffect } from "react";
import { playSound } from "../audio/sound";

/** Where each piece of debris flies, as the hp-debris keyframes' variables. */
const DEBRIS = [
  "[--hp-dx:-90px] [--hp-dy:-40px] [--hp-r:-200deg] size-3 bg-[#1a2028]",
  "[--hp-dx:80px] [--hp-dy:-55px] [--hp-r:160deg] size-2.5 bg-[#3b4754]",
  "[--hp-dx:-60px] [--hp-dy:60px] [--hp-r:220deg] size-2 bg-[#1a2028]",
  "[--hp-dx:110px] [--hp-dy:35px] [--hp-r:-140deg] size-3 bg-[#64748b]",
  "[--hp-dx:20px] [--hp-dy:-80px] [--hp-r:260deg] size-2 bg-[#1a2028]",
  "[--hp-dx:-120px] [--hp-dy:10px] [--hp-r:120deg] size-2.5 bg-[#3b4754]",
  "[--hp-dx:45px] [--hp-dy:75px] [--hp-r:-240deg] size-2 bg-[#64748b]",
  "[--hp-dx:-20px] [--hp-dy:-70px] [--hp-r:180deg] size-1.5 bg-[#1a2028]",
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
 * Their Command Walker goes up: a flash, a fireball, debris and sparks
 * flying off the bar. Reduced motion keeps only a fading glow (the CSS).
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
        className={`hp-blast absolute top-1/2 left-1/2 block -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,#fff6c2_0%,#ffc23d_30%,#ff5a1f_60%,transparent_72%)] ${
          isBig ? "size-64" : "size-44"
        }`}
      />
      {DEBRIS.map((d) => (
        <span
          key={d}
          className={`hp-debris absolute top-1/2 left-1/2 block rounded-[2px] ${d}`}
        />
      ))}
      {SPARKS.map((s) => (
        <span
          key={s}
          className={`hp-debris absolute top-1/2 left-1/2 block size-2 rounded-full bg-[#ffc145] shadow-[0_0_10px_#f59e0b] [--hp-r:0deg] ${s}`}
        />
      ))}
    </span>
  );
}
