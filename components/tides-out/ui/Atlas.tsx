"use client";

import {
  HelpCircle,
  List,
  Map as MapIcon,
  Rocket,
  type LucideIcon,
} from "lucide-react";
import type { JobId } from "@/lib/tides-out/ids";
import type { LevelId, PlaceId } from "@/lib/tides-out/lands";
import { starsOf, type Progress } from "@/lib/tides-out/progress";
import { PIECES, piecesOf, type PiecesGot } from "@/lib/tides-out/far/pieces";
import { FAR, type FarId } from "@/lib/tides-out/far/places";
import {
  isFar,
  OPEN_EDGE,
  REGION_IDS,
  REGION_NAMES,
  type RegionId,
} from "@/lib/tides-out/regions";
import { SECRET_IDS } from "@/lib/tides-out/ids";
import { MAP_PICTURE } from "../pictures";
import RoadLines from "./RoadLines";
import MapMarks, { type MapMark } from "../titanic/MapMarks";
import JobList from "./JobList";
import { DISPLAY, FOCUS, Star } from "./kit";
import LandRoad from "./LandRoad";
import LostThings from "./LostThings";
import { PieceDots } from "./PieceChip";
import Sheet from "./Sheet";

export type AtlasPage = "lands" | "map" | "jobs" | "lost";
const TABS: readonly { id: AtlasPage; name: string; Icon: LucideIcon }[] = [
  { id: "lands", name: "Worlds", Icon: Rocket },
  { id: "map", name: "Map", Icon: MapIcon },
  { id: "jobs", name: "Jobs", Icon: List },
  { id: "lost", name: "Lost things", Icon: HelpCircle },
];

/** Where each name sits on the picture; north is up, home is on the right. */
const PINS: Readonly<Record<RegionId, string>> = {
  coral: "left-1/2 top-[48%] short:left-[43%] short:top-1/2",
  stunt: "left-[75%] top-[51%] short:left-[67%] short:top-1/2",
  wrecks: "left-[56%] top-[72%] short:top-[71%]",
  smokers: "left-[31%] top-[62%] short:top-[70%]",
  ice: "left-[31%] top-[35%] short:top-[30%]",
  trench: "left-[56%] top-[29%] short:top-[29%]",
  airport: "left-[87%] top-[78%] short:top-[71%]",
  city: "left-[38%] top-[88%] short:top-[90%]",
  bones: "left-[13%] top-[49%] short:top-1/2",
  castle: "left-[38%] top-[12%] short:top-[10%]",
  canyon: "left-[86%] top-[23%] short:top-[29%]",
};

/** A far place's own car: how many of its pieces she has, or that it's hers. */
function Pieces({ of, got }: { of: FarId; got: PiecesGot }) {
  const n = piecesOf(got, FAR[of].car);
  return n === PIECES ? (
    <Star isOn className="mx-auto size-5" />
  ) : (
    <PieceDots n={n} className="size-2.5 sm:size-3" />
  );
}

interface AtlasProps {
  page: AtlasPage;
  progress: Progress;
  /** Where she is now; null: in a land, off this map. */
  at: { x: number; z: number; yaw: number } | null;
  land: PlaceId | null;
  region: RegionId;
  titanic: MapMark | null;
  onPage: (page: AtlasPage) => void;
  onTravel: (region: RegionId) => void;
  onJob: (id: JobId) => void;
  onHome: () => void;
  onLand: (id: PlaceId) => void;
  onLevel: (id: LevelId) => void;
  onSay: (text: string) => void;
  onClose: () => void;
}

/** The whole sea bed: go anywhere, take a job, or look what's lost. */
export default function Atlas({
  page,
  progress,
  at,
  land,
  region,
  titanic,
  onPage,
  onTravel,
  onJob,
  onHome,
  onLand,
  onLevel,
  onSay,
  onClose,
}: AtlasProps) {
  const share = (v: number) =>
    `${(50 + (v / (OPEN_EDGE + 70)) * 50).toFixed(1)}%`;
  return (
    <Sheet
      title={TABS.find((t) => t.id === page)!.name}
      testId="atlas"
      onClose={onClose}
      isStill={page === "map"}
      aside={
        page === "jobs" ? (
          <span className="flex items-center gap-1 text-2xl font-extrabold tabular-nums">
            <Star isOn className="size-8" />
            {starsOf(progress)}
          </span>
        ) : page === "lost" ? (
          <span className="text-2xl font-extrabold tabular-nums">
            {progress.secrets.length}/{SECRET_IDS.length}
          </span>
        ) : undefined
      }
      tabs={
        <div role="tablist" aria-label="Pages" className="flex gap-2">
          {TABS.map(({ id, name, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={id === page}
              data-testid={`atlas-${id}`}
              onClick={() => onPage(id)}
              className={`flex min-h-12 flex-1 touch-manipulation items-center justify-center gap-2 rounded-t-xl border-4 border-b-0 border-[#12343b] px-1 text-base leading-none font-bold sm:text-xl ${id === page ? "bg-[#12343b] text-[#fff3dc]" : "bg-[#fffaf0]"} ${FOCUS}`}
            >
              <Icon
                className="hidden size-6 shrink-0 sm:block"
                strokeWidth={2.75}
                aria-hidden="true"
              />
              {name}
            </button>
          ))}
        </div>
      }
    >
      {page === "lands" && (
        <LandRoad
          progress={progress}
          here={land}
          onHome={onHome}
          onLand={onLand}
          onLevel={onLevel}
        />
      )}
      {page === "map" && (
        // safe-area-ok: inside the sheet, which pads for it.
        <div className="absolute inset-x-4 inset-y-3 short:inset-y-2">
          <div className="absolute inset-0 m-auto aspect-square max-h-full max-w-full portrait:w-full landscape:h-full short:aspect-auto short:w-[86%]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={MAP_PICTURE}
              alt=""
              width={1024}
              height={1024}
              draggable={false}
              className="absolute inset-0 size-full rounded-full border-[6px] border-[#12343b] object-fill"
            />
            {/* Inside the picture's border. */}
            <RoadLines className="absolute top-1.5 left-1.5 size-[calc(100%-12px)]" />
            {at && (
              <span
                data-testid="you"
                aria-hidden="true"
                className="absolute z-10 -mt-5 -ml-5 block size-10"
                ref={(el) => {
                  el?.style.setProperty("left", share(at.x));
                  el?.style.setProperty("top", share(at.z));
                }}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-full drop-shadow"
                  ref={(el) =>
                    el?.style.setProperty("transform", `rotate(${at.yaw}rad)`)
                  }
                >
                  <path
                    d="M22 12L4 4l4 8-4 8z"
                    fill="#f2571a"
                    stroke="#fff3dc"
                    strokeWidth="2.6"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            )}
            {titanic && <MapMarks mark={titanic} share={share} />}
            {REGION_IDS.map((id) => (
              <button
                key={id}
                type="button"
                data-testid={`go-${id}`}
                aria-label={`Go to ${REGION_NAMES[id]}${isFar(id) ? `, ${piecesOf(progress.pieces, FAR[id].car)} of ${PIECES} pieces` : ""}`}
                onClick={() => onTravel(id)}
                className={`absolute flex min-h-11 flex-col justify-center gap-1 -translate-x-1/2 -translate-y-1/2 touch-manipulation items-center rounded-2xl w-max max-w-24 border-[3px] border-[#12343b] px-1.5 py-1 text-center text-[13px] leading-none text-balance shadow-[0_3px_0_#12343b] active:mt-1 active:shadow-none sm:max-w-none sm:border-4 sm:px-3 sm:text-lg short:min-h-10 short:flex-row short:items-center short:gap-2 short:text-sm short:whitespace-nowrap ${DISPLAY} ${PINS[id]} ${at && id === region ? "bg-[#ffb52e]" : "bg-[#fff3dc]"} ${FOCUS}`}
              >
                {REGION_NAMES[id]}
                {isFar(id) && <Pieces of={id} got={progress.pieces} />}
              </button>
            ))}
          </div>
        </div>
      )}
      {page === "jobs" && (
        <JobList region={region} progress={progress} onPick={onJob} />
      )}
      {page === "lost" && (
        <LostThings region={region} progress={progress} onSay={onSay} />
      )}
    </Sheet>
  );
}
