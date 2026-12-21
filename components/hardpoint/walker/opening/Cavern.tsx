import type { OpeningBeatId } from "@/lib/hardpoint/walker/origin";
import { openingYouBackArt, saltHerArt } from "../../art/art";
import Picture from "../../art/Picture";
import Place from "./Place";

interface CavernProps {
  id: OpeningBeatId;
  isShown: boolean;
  /** The cavern's slow drift, or nothing (less motion, or not yet). */
  move: string;
  /** How it dissolves in. */
  fade: string;
}

/**
 * The cavern, and her in it: barely there under your lamp, then found
 * (a knee, a hand resting on it), then close with you small before her, your back to us, and her eye lit
 * and lighting you.
 */
export default function Cavern({ id, isShown, move, fade }: CavernProps) {
  const isLit = id === "lit";
  const isClose = id === "climb" || isLit;
  const isFound = id !== "shape";
  const isYouThere = isClose;
  return (
    <div
      className={`absolute inset-0 overflow-hidden ${fade} ${
        isShown ? "" : "opacity-0"
      }`}
    >
      <div
        className={`absolute inset-0 origin-[50%_70%] transition-transform duration-[2400ms] ease-in-out motion-reduce:transition-none ${
          isClose ? "scale-[1.12]" : ""
        }`}
      >
        <Place place="cavern" className={move} />
        <div className="absolute bottom-[6%] left-1/2 aspect-square h-[min(64%,104vw)] -translate-x-1/2 landscape:bottom-[3%] landscape:h-[76%]">
          <span className="absolute bottom-[3%] left-1/2 h-[8%] w-[70%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(0,0,0,.7),transparent)]" />
          {/* Painted in brighter light than the cavern's: dimmed to it, and
              all but lost in the dark until the lamp finds her. */}
          <div
            className={`absolute inset-0 transition-[filter] duration-[1200ms] motion-reduce:transition-none ${
              isFound
                ? "[filter:brightness(.62)_saturate(.85)_sepia(.12)]"
                : "[filter:brightness(.25)_saturate(.7)_sepia(.12)]"
            }`}
          >
            <Picture
              src={saltHerArt(false)}
              width={1040}
              height={1040}
              isLazy
              className="absolute inset-0 h-full w-full object-contain object-bottom"
            />
            <Picture
              src={saltHerArt(true)}
              width={1040}
              height={1040}
              isLazy
              className={`absolute inset-0 h-full w-full object-contain object-bottom ${
                isLit ? "hp-salt-wake" : "opacity-0"
              }`}
            />
          </div>
          {/* Her eye's light, spilling onto the salt. */}
          <span
            className={`absolute top-[2%] left-1/2 size-[90%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,166,77,.55),rgba(255,166,77,.12)_45%,transparent)] mix-blend-screen ${
              isLit ? "hp-salt-wake" : "opacity-0"
            }`}
          />
          {/* You, small before her, your back to us: lit amber as she wakes. */}
          <div
            data-testid="hp-film-you"
            className={`absolute -bottom-[9%] left-[30%] aspect-square h-[52%] -translate-x-1/2 transition-opacity duration-[1200ms] motion-reduce:transition-none ${
              isYouThere ? "" : "opacity-0"
            }`}
          >
            <div
              className={`hp-op-you h-full w-full transition-[filter] duration-[2000ms] motion-reduce:transition-none ${
                isLit
                  ? "delay-[700ms] [filter:brightness(.95)_sepia(.45)_saturate(1.5)_drop-shadow(0_0_10px_rgba(255,166,77,.45))]"
                  : "[filter:brightness(.6)_saturate(.85)]"
              }`}
            >
              <Picture
                src={openingYouBackArt()}
                width={1040}
                height={1040}
                isLazy
                className="h-full w-full object-contain object-bottom"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
