import { Fish, Flag, Home, Pickaxe, Waves } from "lucide-react";
import { jobOf } from "@/lib/tides-out/jobs";
import {
  BURIED,
  HITS,
  TANK,
  TIDE,
  type Run,
  type Session,
} from "@/lib/tides-out/session";
import { CANYON_L } from "@/lib/tides-out/world";
import { placeWord } from "@/lib/tides-out/words";
import { DISPLAY, GLASS, Pearl, Star } from "./kit";

/** What the display shows; made ten times a second from the run. */
export interface RunView {
  kind: Run["kind"];
  id: Run["id"];
  /** Seconds left, or gone where less is better. */
  time: number;
  isHurry: boolean;
  /** Stars this go would get if it stopped now. */
  stars: number;
  main: number;
  side: number;
  /** 0 to 1: the tide, the way home. */
  bar: number;
  /** 0 to 1: the wave behind. */
  bar2: number;
}

export function viewOf(s: Session): RunView | null {
  const { run } = s;
  if (!run) return null;
  const { goals, limit } = jobOf(run.id);
  const t = run.phase === "count" ? 0 : run.t;
  const over = run.phase === "over";
  const view: RunView = {
    kind: run.kind,
    id: run.id,
    time: Math.max(0, Math.ceil(limit - t)),
    isHurry: !over && limit - t < 10,
    stars: 0,
    main: 0,
    side: 0,
    bar: 0,
    bar2: 0,
  };
  const more = (n: number) => goals.filter((g) => n >= g).length;
  const less = (n: number) => Math.max(1, goals.filter((g) => n <= g).length);
  switch (run.kind) {
    case "treasure":
      view.main = run.banked;
      view.side = run.carried;
      view.stars = more(run.banked);
      view.bar =
        t < TIDE.from ? 0 : Math.min(1, (t - TIDE.from) / (limit - TIDE.from));
      break;
    case "race":
      view.main = run.place;
      view.side = Math.min(
        s.world.sea.race.laps,
        1 + Math.floor(run.passed / s.world.sea.race.gates.length)
      );
      view.stars = Math.max(0, 4 - run.place);
      view.time = Math.floor(t);
      view.isHurry = false;
      break;
    case "rescue":
      view.main = run.saved;
      view.side = run.tank.length;
      view.stars = more(run.saved);
      break;
    case "hunt":
      view.main = run.buried.filter((b) => b.isDug).length;
      view.time = Math.floor(t);
      view.stars = less(t);
      break;
    case "chase":
      view.main = run.hits;
      view.time = Math.floor(t);
      view.stars = less(t);
      break;
    case "air":
      view.main = run.points;
      view.stars = more(run.points);
      break;
    case "wave":
      view.main = run.pearls;
      view.bar = Math.max(0, Math.min(1, s.drive.x / CANYON_L));
      view.bar2 = Math.max(0, Math.min(1, run.waveX / CANYON_L));
      view.stars = more(100 + run.pearls);
      view.isHurry = false;
  }
  return view;
}

const CHIP = `flex items-center gap-2 rounded-full ${GLASS} px-4 py-1 text-2xl font-extrabold tabular-nums sm:text-3xl short:text-xl`;
const ICON = "size-6 sm:size-7";

/** One strip along the top: what counts, the time, and the stars so far. */
export default function RunHud({ view }: { view: RunView }) {
  const clock = `${Math.floor(view.time / 60)}:${String(view.time % 60).padStart(2, "0")}`;
  return (
    <div
      data-testid="run-hud"
      className="flex max-w-full flex-col items-center gap-2"
    >
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Main view={view} />
        {view.kind !== "wave" && (
          <span
            data-testid="clock"
            className={`${CHIP} ${view.isHurry ? "!bg-[#d8430c] !text-white" : ""}`}
          >
            {clock}
          </span>
        )}
        <span
          className={`${CHIP} px-2`}
          role="img"
          aria-label={`${view.stars} stars so far`}
        >
          {[1, 2, 3].map((i) => (
            <Star
              key={i}
              isOn={i <= view.stars}
              className={`size-6 sm:size-7 ${i <= view.stars ? "" : "opacity-30"}`}
            />
          ))}
        </span>
      </div>
      {(view.kind === "treasure" || view.kind === "wave") && (
        <Meter view={view} />
      )}
    </div>
  );
}

function Main({ view }: { view: RunView }) {
  switch (view.kind) {
    case "treasure":
      return (
        <>
          <span className={CHIP} aria-label={`${view.main} safe at home`}>
            <Home className={ICON} strokeWidth={3} aria-hidden="true" />
            {view.main}
          </span>
          <span
            data-testid="carried"
            className={`${CHIP} ${view.side > 0 ? "!bg-[#ffb52e] !text-[#12343b]" : ""}`}
            aria-label={`${view.side} on board`}
          >
            <Pearl />+{view.side}
          </span>
        </>
      );
    case "race":
      return (
        <>
          <span className={`${CHIP} ${DISPLAY} font-normal`}>
            {placeWord(view.main)}
          </span>
          <span className={CHIP} aria-label={`Lap ${view.side} of 2`}>
            <Flag className={ICON} strokeWidth={3} aria-hidden="true" />
            {view.side}/2
          </span>
        </>
      );
    case "rescue":
      return (
        <>
          <span className={CHIP} aria-label={`${view.main} saved`}>
            <Waves className={ICON} strokeWidth={3} aria-hidden="true" />
            {view.main}
          </span>
          <span className={CHIP} aria-label={`${view.side} on board`}>
            <Pips n={view.side} of={TANK} icon="fish" />
          </span>
        </>
      );
    case "hunt":
      return (
        <span className={CHIP} aria-label={`${view.main} of 5 dug up`}>
          <Pips n={view.main} of={BURIED} icon="dig" />
        </span>
      );
    case "chase":
      return (
        <span className={CHIP} aria-label={`${view.main} of 3 bumps`}>
          <Pips n={view.main} of={HITS} icon="bump" />
        </span>
      );
    case "air":
      return (
        <span data-testid="points" className={`${CHIP} ${DISPLAY} font-normal`}>
          {view.main.toLocaleString("en")}
        </span>
      );
    case "wave":
      return (
        <span className={CHIP} aria-label={`${view.main} on board`}>
          <Pearl />
          {view.main}
        </span>
      );
  }
}

function Pips({
  n,
  of,
  icon,
}: {
  n: number;
  of: number;
  icon: "fish" | "dig" | "bump";
}) {
  return (
    <>
      {Array.from({ length: of }, (_, i) => {
        const tone = i < n ? "text-[#ffb52e]" : "text-[#fff3dc]/30";
        if (icon === "fish")
          return (
            <Fish
              key={i}
              className={`${ICON} ${tone}`}
              strokeWidth={3}
              aria-hidden="true"
            />
          );
        if (icon === "dig")
          return (
            <Pickaxe
              key={i}
              className={`${ICON} ${tone}`}
              strokeWidth={3}
              aria-hidden="true"
            />
          );
        return (
          <span
            key={i}
            aria-hidden="true"
            className={`block size-6 rounded-full border-[3px] border-[#fff3dc] ${i < n ? "bg-[#f2571a]" : "bg-transparent"}`}
          />
        );
      })}
    </>
  );
}

/** The tide coming up, or the way home with the sea behind. */
function Meter({ view }: { view: RunView }) {
  const isWave = view.kind === "wave";
  return (
    <div
      aria-hidden="true"
      className={`relative h-6 w-[min(80vw,26rem)] overflow-hidden rounded-full ${GLASS}`}
    >
      {/* safe-area-ok: inside the meter. */}
      <span
        className="absolute inset-y-0 left-0 bg-[#12a5a0]"
        ref={(el) => {
          el?.style.setProperty(
            "width",
            `${(isWave ? view.bar2 : view.bar) * 100}%`
          );
        }}
      />
      {isWave && (
        <span
          className="absolute top-0 -ml-2.5 size-5 rounded-full border-[3px] border-[#fff3dc] bg-[#f2571a]"
          ref={(el) => {
            el?.style.setProperty("left", `${3 + view.bar * 92}%`);
          }}
        />
      )}
      <Home
        className="absolute top-0 right-1.5 size-5 text-[#fff3dc]"
        strokeWidth={3}
      />
    </div>
  );
}
