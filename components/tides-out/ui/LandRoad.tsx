import { Waves } from "lucide-react";
import {
  FLAGS_TO_OPEN,
  flagsIn,
  gnomesIn,
  isLandOpen,
  LANDS,
  numberOf,
  type LandId,
  type LevelId,
} from "@/lib/tides-out/lands";
import type { Progress } from "@/lib/tides-out/progress";
import { landPicture } from "../pictures";
import { DISPLAY, FOCUS } from "./kit";
import { Flag, GoldGnome, Stopwatch } from "./LandCards";

interface LandRoadProps {
  progress: Progress;
  /** The land she is in, or null: the sea bed. */
  here: LandId | null;
  onHome: () => void;
  onLand: (id: LandId) => void;
  onLevel: (id: LevelId) => void;
}

/** The road beyond the door: every land, its levels, and what's next. */
export default function LandRoad({
  progress,
  here,
  onHome,
  onLand,
  onLevel,
}: LandRoadProps) {
  return (
    <ol className="mx-auto flex max-w-3xl flex-col items-center">
      <li>
        <button
          type="button"
          data-testid="land-home"
          onClick={onHome}
          className={`flex min-h-16 touch-manipulation items-center gap-3 rounded-full border-4 border-[#12343b] px-6 text-2xl shadow-[0_5px_0_#12343b] active:translate-y-1 active:shadow-none ${DISPLAY} ${here ? "bg-[#fffaf0]" : "bg-[#ffb52e]"} ${FOCUS}`}
        >
          <Waves className="size-8" strokeWidth={2.75} aria-hidden="true" />
          The sea bed
        </button>
      </li>
      {LANDS.map((land, i) =>
        isLandOpen(progress, land.id) ? (
          <li key={land.id} className="flex w-full flex-col items-center">
            <Bend isOdd={i % 2 === 1} />
            <section
              aria-label={land.name}
              className={`w-full overflow-hidden rounded-3xl border-[5px] border-[#12343b] shadow-[0_7px_0_#12343b] ${here === land.id ? "bg-[#ffb52e]" : "bg-[#fffaf0]"}`}
            >
              <button
                type="button"
                data-testid={`land-${land.id}`}
                onClick={() => onLand(land.id)}
                className={`relative block w-full touch-manipulation ${FOCUS}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={landPicture(land.id)}
                  alt=""
                  width={960}
                  height={400}
                  draggable={false}
                  className="aspect-[3.1] w-full bg-[#1b2333] object-cover short:aspect-[4]"
                />
                <span
                  className={`${DISPLAY} absolute bottom-2 left-4 text-4xl leading-none text-[#fff3dc] [-webkit-text-stroke:9px_#12343b] [paint-order:stroke_fill] sm:text-6xl`}
                >
                  {land.name}
                </span>
                <span className="absolute top-3 right-3 flex items-center gap-1.5 rounded-full border-4 border-[#12343b] bg-[#fff3dc] px-3 py-0.5 text-xl font-extrabold tabular-nums">
                  <Flag isOn className="size-7" />
                  {flagsIn(progress, land.id)}
                  <GoldGnome isOn className="ml-1.5 size-7" />
                  {gnomesIn(progress, land.id)}
                </span>
              </button>
              <ul className="grid grid-cols-2 gap-2 border-t-[5px] border-[#12343b] p-3 sm:grid-cols-3">
                {land.levels.map((l) => {
                  const got = progress.lands[l.id];
                  return (
                    <li key={l.id}>
                      <button
                        type="button"
                        data-testid={`level-${l.id}`}
                        onClick={() => onLevel(l.id)}
                        className={`flex min-h-[5.5rem] w-full touch-manipulation flex-col items-center justify-between gap-1 rounded-2xl border-4 border-[#12343b] bg-[#fff3dc] px-2 py-2 shadow-[0_4px_0_#12343b] active:translate-y-1 active:shadow-none ${FOCUS}`}
                      >
                        <span className="text-lg leading-tight font-bold text-balance">
                          {numberOf(l.id)}. {l.name}
                        </span>
                        <span
                          className="flex gap-1.5"
                          role="img"
                          aria-label={`${got ? "Flag" : "No flag yet"}${got?.quick ? ", quick" : ""}${got?.gnome ? ", golden gnome" : ""}`}
                        >
                          <Flag isOn={!!got} className="size-7" />
                          <Stopwatch isOn={!!got?.quick} className="size-7" />
                          <GoldGnome isOn={!!got?.gnome} className="size-7" />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          </li>
        ) : (
          i > 0 &&
          isLandOpen(progress, LANDS[i - 1].id) && (
            <Fog key={land.id} isOdd={i % 2 === 1}>
              {FLAGS_TO_OPEN - flagsIn(progress, LANDS[i - 1].id)} more{" "}
              {FLAGS_TO_OPEN - flagsIn(progress, LANDS[i - 1].id) === 1
                ? "flag"
                : "flags"}{" "}
              and you&apos;re in!
            </Fog>
          )
        )
      )}
      {isLandOpen(progress, LANDS[LANDS.length - 1].id) && (
        <Fog isOdd={LANDS.length % 2 === 1}>Something&apos;s coming...</Fog>
      )}
    </ol>
  );
}

/** A bit of the road. */
function Bend({ isOdd }: { isOdd: boolean }) {
  const way = isOdd
    ? "M100 -4C100 30 40 22 60 44S100 60 100 84"
    : "M100 -4C100 30 160 22 140 44S100 60 100 84";
  return (
    <svg viewBox="0 0 200 80" className="-my-1 h-20 w-52" aria-hidden="true">
      <path d={way} fill="none" stroke="#12343b" strokeWidth="26" />
      <path d={way} fill="none" stroke="#8b9aa0" strokeWidth="17" />
      <path
        d={way}
        fill="none"
        stroke="#fff3dc"
        strokeWidth="3.4"
        strokeDasharray="9 8"
      />
    </svg>
  );
}

function Fog({
  isOdd,
  children,
}: {
  isOdd: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className="flex w-full flex-col items-center">
      <Bend isOdd={isOdd} />
      <div className="flex min-h-32 w-full max-w-md flex-col items-center justify-center rounded-[3rem] border-[5px] border-dashed border-[#9aa8a6] bg-[#dfe3dc] p-4 text-center">
        <span className={`${DISPLAY} text-7xl leading-none text-[#7d8d8c]`}>
          ?
        </span>
        <span className="text-xl font-bold text-[#4a6469]">{children}</span>
      </div>
    </li>
  );
}
