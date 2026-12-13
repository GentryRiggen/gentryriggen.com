import { COMMANDERS } from "@/lib/hardpoint/run/commanders";
import { MODULES } from "@/lib/hardpoint/run/modules";
import { commanderAt, recordOf } from "@/lib/hardpoint/run/run";
import type { RunRecord, RunState } from "@/lib/hardpoint/run/types";
import MechArt from "../battle/MechArt";
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "../commander/Portrait";
import ModuleIcon from "./ModuleIcon";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  PANEL,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";

interface RunSummaryProps {
  run: RunState;
  best: RunRecord | null;
  onNewRun: () => void;
  onTitle: () => void;
}

/** Sparks for the victory screen: position and delay, written out for Tailwind. */
const SPARKS = [
  "left-[8%] top-[18%] [animation-delay:0ms]",
  "left-[22%] top-[6%] [animation-delay:400ms]",
  "left-[78%] top-[10%] [animation-delay:200ms]",
  "left-[90%] top-[24%] [animation-delay:700ms]",
  "left-[5%] top-[30%] [animation-delay:900ms]",
  "left-[93%] top-[33%] [animation-delay:1100ms]",
  "left-[50%] top-[4%] [animation-delay:600ms]",
];

function describeBest(best: RunRecord): string {
  if (best.won) return `Best run: won, ${best.mechsDestroyed} mechs destroyed`;
  return `Best run: ${best.battlesWon} of ${COMMANDERS.length} battles won, ${best.mechsDestroyed} mechs destroyed`;
}

function sameRecord(a: RunRecord, b: RunRecord | null): boolean {
  return (
    !!b &&
    a.won === b.won &&
    a.battlesWon === b.battlesWon &&
    a.mechsDestroyed === b.mechsDestroyed
  );
}

/** The end of a run: how far, the numbers, the best run, and again. */
export default function RunSummary({
  run,
  best,
  onNewRun,
  onTitle,
}: RunSummaryProps) {
  const isWin = run.result === "won";
  const lostTo = commanderAt(run.stage);
  const isBest = sameRecord(recordOf(run), best);
  const stats = [
    { label: "Battles won", value: run.stats.battlesWon },
    { label: "Mechs destroyed", value: run.stats.mechsDestroyed },
    { label: "Mechs lost", value: run.stats.mechsLost },
    { label: "Deck", value: run.deck.length },
  ];
  return (
    <div
      data-testid="hp-summary"
      data-result={run.result ?? ""}
      className={`relative flex h-full w-full justify-center overflow-hidden ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      {isWin && (
        // safe-area-ok: decorative glow and sparks, nothing touchable
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          <div className="hp-flash absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(255,193,69,.35),transparent_60%)]" />
          {SPARKS.map((spot) => (
            <span
              key={spot}
              className={`hp-twinkle absolute block size-3 rotate-45 rounded-sm bg-[#ffc145] shadow-[0_0_12px_#f59e0b] ${spot}`}
            />
          ))}
        </div>
      )}
      <div className="relative flex h-full w-full max-w-md flex-col items-center justify-center gap-4 text-center">
        <div
          className={`relative grid size-28 place-items-center rounded-3xl ring-4 ${
            isWin
              ? "hp-bob bg-gradient-to-b from-[#fff7d6] to-[#ffc145] ring-[#d97706]"
              : "bg-gradient-to-b from-[#c9d4da] to-[#7b8a96] ring-[#b91c1c]"
          }`}
        >
          {isWin ? (
            <MechArt unit="artillery" className="w-20" />
          ) : (
            <span
              className={`absolute inset-0 block overflow-hidden rounded-3xl ${PORTRAIT_TILE[lostTo.id]}`}
            >
              <Portrait
                id={lostTo.id}
                expression="gloat"
                className={PORTRAIT_FILL}
              />
            </span>
          )}
        </div>
        <div className="hp-rise">
          <h1
            className={`${DISPLAY} text-4xl font-black tracking-wide sm:text-5xl ${
              isWin
                ? "text-[#ffc145] drop-shadow-[0_3px_0_#7c4204]"
                : "text-[#f87171] drop-shadow-[0_3px_0_#450a0a]"
            }`}
          >
            {isWin ? "WARLORD DOWN" : "RUN OVER"}
          </h1>
          <p className="mt-2 text-base text-[#e6edf0]/85">
            {isWin
              ? `You beat all ${COMMANDERS.length} commanders. Warlord Kessra's fortress has fallen!`
              : `${lostTo.name} stopped you at battle ${run.stage + 1} of ${COMMANDERS.length}.`}
          </p>
        </div>

        <dl
          className={`${PANEL} hp-rise grid w-full grid-cols-2 gap-px overflow-hidden p-0 [animation-delay:150ms]`}
        >
          {stats.map((s) => (
            <div key={s.label} className="bg-[#141b22] px-3 py-3">
              <dt className="text-xs tracking-wide text-[#e6edf0]/60 uppercase">
                {s.label}
              </dt>
              <dd
                className={`${DISPLAY} text-3xl leading-tight font-bold text-[#e6edf0]`}
              >
                {s.value}
              </dd>
            </div>
          ))}
        </dl>

        {run.modules.length > 0 && (
          <ul
            data-testid="hp-summary-modules"
            aria-label="Your modules"
            className="hp-rise flex w-full flex-wrap justify-center gap-2 [animation-delay:200ms]"
          >
            {run.modules.map((id) => (
              <li
                key={id}
                className="flex items-center gap-1.5 rounded-xl border border-[#7c4204] bg-[#141b22] py-1 pr-2.5 pl-1"
              >
                <ModuleIcon id={id} className="size-7" />
                <span className={`${DISPLAY} text-sm font-bold text-[#e6edf0]`}>
                  {MODULES[id].name}
                </span>
              </li>
            ))}
          </ul>
        )}

        {best && (
          <p
            data-testid="hp-best"
            className="hp-rise text-sm font-semibold text-[#7dd3fc] [animation-delay:250ms]"
          >
            {isBest ? "★ New best run!" : describeBest(best)}
          </p>
        )}

        <div className="hp-rise flex w-full flex-col gap-3 [animation-delay:300ms]">
          <button
            type="button"
            data-testid="hp-summary-new"
            onClick={onNewRun}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 text-xl font-bold`}
          >
            New run
          </button>
          <button
            type="button"
            data-testid="hp-summary-title"
            onClick={onTitle}
            className={`${GHOST_BUTTON} min-h-12 text-lg`}
          >
            Title
          </button>
        </div>
      </div>
    </div>
  );
}
