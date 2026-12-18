import type { RefObject } from "react";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { type WalkerWho, stageArt } from "../art/art";
import Picture from "../art/Picture";
import type { PaintedId } from "./arrivals";

interface WalkerStageProps {
  who: WalkerWho;
  /** How far a player's is rebuilt. */
  stage?: WalkerStageId;
  /** Where its live 3D is drawn (0.51.0, useWake.ts), over the pictures. */
  canvas?: RefObject<HTMLCanvasElement | null>;
  isLive?: boolean;
  /** How it turns up: matchup/arrivals.ts. */
  entry?: PaintedId;
  className?: string;
}

/** Sparks off the feet, as lines from one point (viewBox 0 0 100 100). */
const SPARKS = [
  "M 50 90 L 22 74",
  "M 50 90 L 30 66",
  "M 50 90 L 40 70",
  "M 50 90 L 61 68",
  "M 50 90 L 72 72",
  "M 50 90 L 80 80",
  "M 50 90 L 14 86",
  "M 50 90 L 88 88",
];

/**
 * One side of the matchup: a painted Walker turning up (dropping in,
 * waking in the dark, out of haze, built by a scan or striding out of fog)
 * and its lights coming on. Two pictures, dark and lit, and a few effects;
 * the live 3D over them once it is ready. The timing is the `hp-arr` block
 * in globals.css and starts when an ancestor has `hp-boarding`; the lit end
 * state is the default, so a cut (or no animation) shows it standing lit.
 * Sized by its height.
 */
export default function WalkerStage({
  who,
  stage,
  canvas,
  isLive = false,
  entry = "ignite",
  className = "",
}: WalkerStageProps) {
  const hasGround = entry === "slam" || entry === "stride";
  return (
    <div
      aria-hidden="true"
      data-live={isLive}
      data-entry={entry}
      className={`hp-arr pointer-events-none aspect-[13/14] ${className}`}
    >
      {(entry === "haze" || entry === "stride") && (
        <div className="hp-arr-fog absolute inset-x-[-20%] top-[30%] bottom-0 bg-[radial-gradient(ellipse_at_30%_70%,rgba(170,184,200,.55),transparent_60%),radial-gradient(ellipse_at_75%_55%,rgba(150,165,182,.45),transparent_55%)]" />
      )}
      <div className="hp-arr-body absolute inset-0 origin-bottom">
        {entry === "ignite" && (
          <Picture
            src={stageArt(who, false, stage)}
            width={1040}
            height={1120}
            isPriority
            className="hp-arr-shape absolute inset-0 h-full w-full [filter:brightness(0)]"
          />
        )}
        <Picture
          src={stageArt(who, false, stage)}
          width={1040}
          height={1120}
          isPriority
          className="hp-arr-dark absolute inset-0 h-full w-full"
        />
        {entry === "scan" && (
          <Picture
            src={stageArt(who, true, stage)}
            width={1040}
            height={1120}
            isPriority
            className="hp-arr-holo absolute inset-0 h-full w-full [filter:grayscale(1)_sepia(1)_hue-rotate(150deg)_saturate(4)_brightness(1.5)]"
          />
        )}
        {entry === "haze" && (
          <Picture
            src={stageArt(who, true, stage)}
            width={1040}
            height={1120}
            isPriority
            className="hp-arr-ghost absolute inset-0 h-full w-full [filter:grayscale(1)_brightness(2.2)]"
          />
        )}
        <Picture
          src={stageArt(who, true, stage)}
          width={1040}
          height={1120}
          isPriority
          className="hp-arr-lit absolute inset-0 h-full w-full"
        />
      </div>
      <canvas
        ref={canvas}
        className={`absolute inset-0 h-full w-full transition-opacity duration-200 ${
          isLive ? "" : "opacity-0"
        }`}
      />
      {hasGround && (
        <>
          <div className="hp-arr-ring absolute top-[91%] left-1/2 h-[10%] w-[78%] rounded-[50%] border-2 border-white/80 shadow-[0_0_24px_rgba(255,255,255,.35)]" />
          <div className="hp-arr-dust absolute top-[80%] left-1/2 h-[22%] w-[110%] bg-[radial-gradient(ellipse_at_center,rgba(196,186,170,.6),rgba(196,186,170,.18)_45%,transparent_70%)]" />
        </>
      )}
      {entry === "slam" && (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          {SPARKS.map((d) => (
            <path
              key={d}
              d={d}
              pathLength={1}
              vectorEffect="non-scaling-stroke"
              className="hp-arr-spark fill-none stroke-[#ffd27a] stroke-2"
            />
          ))}
        </svg>
      )}
      {entry === "scan" && (
        <div className="hp-arr-sweep absolute inset-0">
          <div className="absolute inset-x-[-6%] top-0 h-[3px] -translate-y-1/2 bg-[#bff4ff] shadow-[0_0_14px_4px_rgba(110,220,255,.7)]" />
        </div>
      )}
      {entry === "ignite" && (
        <div className="hp-arr-pulse absolute top-[30%] left-1/2 size-[90%] rounded-full border-2 border-white/70" />
      )}
      <div className="hp-arr-flash absolute top-[30%] left-1/2 size-[34%] rounded-full bg-[radial-gradient(circle,#fff_0%,rgba(255,255,255,.5)_18%,rgba(255,255,255,.12)_40%,transparent_68%)]" />
    </div>
  );
}
