import { useState } from "react";
import { ChevronDown, Orbit, Waves } from "lucide-react";
import {
  crownOf,
  flagsIn,
  flagsToGo,
  gnomesIn,
  LANDS,
  numberOf,
  type LandId,
  type LevelId,
  type PlaceId,
} from "@/lib/tides-out/lands";
import type { Progress } from "@/lib/tides-out/progress";
import { landPicture } from "../pictures";
import { DISPLAY, FOCUS } from "./kit";
import { CrownIcon, Flag, GoldGnome } from "./LandCards";

interface LandRoadProps {
  progress: Progress;
  /** Where she is, or null: the sea bed. */
  here: PlaceId | null;
  onHome: () => void;
  onLand: (id: PlaceId) => void;
  onLevel: (id: LevelId) => void;
}

const EDGE = "border-4 border-[#12343b]";
const PRESS =
  "touch-manipulation shadow-[0_5px_0_#12343b] active:translate-y-1 active:shadow-none";

/** Every world there is: go to one, or straight to one of its levels. */
export default function LandRoad({
  progress,
  here,
  onHome,
  onLand,
  onLevel,
}: LandRoadProps) {
  const [open, setOpen] = useState<LandId | null>(
    here && here !== "middle" ? here : null
  );
  const middles = [
    {
      id: "middle",
      name: "The Middle",
      Icon: Orbit,
      isHere: here === "middle",
      go: () => onLand("middle"),
    },
    {
      id: "home",
      name: "The sea bed",
      Icon: Waves,
      isHere: here === null,
      go: onHome,
    },
  ];
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <div className="flex flex-wrap justify-center gap-3">
        {middles.map(({ id, name, Icon, isHere, go }) => (
          <button
            key={id}
            type="button"
            data-testid={`land-${id}`}
            onClick={go}
            className={`flex min-h-14 flex-1 items-center justify-center gap-2.5 rounded-full px-5 text-xl whitespace-nowrap sm:flex-none sm:text-2xl ${EDGE} ${PRESS} ${DISPLAY} ${isHere ? "bg-[#ffb52e]" : "bg-[#fffaf0]"} ${FOCUS}`}
          >
            <Icon className="size-7" strokeWidth={2.75} aria-hidden="true" />
            {name}
          </button>
        ))}
      </div>
      <ul className="grid grid-flow-dense gap-5 sm:grid-cols-2">
        {LANDS.map((land) => {
          const more = flagsToGo(progress, land.id);
          const isOpen = open === land.id && more === 0;
          return (
            <li key={land.id} className={isOpen ? "sm:col-span-2" : ""}>
              <section
                aria-label={land.name}
                className={`overflow-hidden rounded-3xl border-[5px] border-[#12343b] shadow-[0_6px_0_#12343b] ${here === land.id ? "bg-[#ffb52e]" : "bg-[#fffaf0]"}`}
              >
                <button
                  type="button"
                  data-testid={`land-${land.id}`}
                  data-asleep={more > 0}
                  disabled={more > 0}
                  aria-label={
                    more > 0
                      ? `${land.name}: asleep, ${more} more flags`
                      : `Go to ${land.name}`
                  }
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
                    className={`aspect-[2.4] w-full bg-[#1b2333] object-cover ${isOpen ? "sm:aspect-[4]" : ""} ${more > 0 ? "opacity-35 grayscale" : ""}`}
                  />
                  <span
                    className={`${DISPLAY} absolute right-3 bottom-2 left-4 text-left text-3xl leading-none text-[#fff3dc] [-webkit-text-stroke:8px_#12343b] [paint-order:stroke_fill] sm:text-4xl`}
                  >
                    {land.name}
                  </span>
                  {more > 0 && (
                    <span className="absolute top-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border-4 border-[#12343b] bg-[#fff3dc] px-4 py-1 text-lg font-extrabold whitespace-nowrap">
                      Zzz... {more} more
                      <Flag isOn className="size-6" />
                    </span>
                  )}
                </button>
                {more === 0 && (
                  <button
                    type="button"
                    data-testid={`levels-${land.id}`}
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? null : land.id)}
                    className={`flex min-h-12 w-full touch-manipulation items-center gap-1.5 border-t-[5px] border-[#12343b] px-4 text-lg font-extrabold tabular-nums ${FOCUS}`}
                  >
                    <Flag isOn className="size-6" />
                    {flagsIn(progress, land.id)}/{land.levels.length}
                    <GoldGnome isOn className="ml-2 size-6" />
                    {gnomesIn(progress, land.id)}
                    <span className="ml-auto">Levels</span>
                    <ChevronDown
                      className={`size-6 transition-transform ${isOpen ? "rotate-180" : ""}`}
                      strokeWidth={3}
                      aria-hidden="true"
                    />
                  </button>
                )}
                {isOpen && (
                  <ul className="grid grid-cols-2 gap-2 px-3 pb-4 sm:grid-cols-3">
                    {land.levels.map((l) => {
                      const got = progress.lands[l.id];
                      const crown = crownOf(l.quick, got);
                      return (
                        <li key={l.id}>
                          <button
                            type="button"
                            data-testid={`level-${l.id}`}
                            onClick={() => onLevel(l.id)}
                            className={`flex h-full min-h-[5.5rem] w-full flex-col items-center justify-between gap-1 rounded-2xl bg-[#fff3dc] px-2 py-2 ${EDGE} ${PRESS} ${FOCUS}`}
                          >
                            <span className="text-lg leading-tight font-bold text-balance">
                              {numberOf(l.id)}. {l.name}
                            </span>
                            <span
                              className="flex gap-1.5"
                              role="img"
                              aria-label={`${got ? "Flag" : "No flag yet"}${crown ? `, ${crown} crown` : ""}${got?.gnome ? ", golden gnome" : ""}`}
                            >
                              <Flag isOn={!!got} className="size-7" />
                              <CrownIcon of={crown} className="size-7" />
                              <GoldGnome
                                isOn={!!got?.gnome}
                                className="size-7"
                              />
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
