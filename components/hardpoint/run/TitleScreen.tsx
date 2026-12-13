import Image from "next/image";
import Link from "next/link";
import { COMMANDERS } from "@/lib/hardpoint/run/commanders";
import type { SaveNotice } from "@/lib/hardpoint/save";
import type { RunRecord, RunState } from "@/lib/hardpoint/run/types";
import { HARDPOINT_VERSION } from "@/lib/hardpoint/version";
import { hardpointChannels } from "../audio/sound";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";

interface TitleScreenProps {
  /** Hide the run buttons until the save is read (no flash of "New run"). */
  isLoaded: boolean;
  run: RunState | null;
  best: RunRecord | null;
  /** Something to say about the save (reset, repaired, can't save). */
  notice?: SaveNotice | null;
  isQuickEnemy: boolean;
  /** Commanders talk in battle. */
  isChatterOn: boolean;
  onNewRun: () => void;
  onContinue: () => void;
  onAbandon: () => void;
  onHowTo: () => void;
  onToggleQuick: () => void;
  onToggleChatter: () => void;
}

interface SwitchProps {
  label: string;
  isOn: boolean;
  testId: string;
  onToggle: () => void;
}

/** A setting's on/off switch. */
function Switch({ label, isOn, testId, onToggle }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      data-testid={testId}
      onClick={onToggle}
      className="flex min-h-11 touch-manipulation items-center justify-between gap-2 rounded-xl px-2 text-sm font-semibold text-[#e6edf0]/80 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]"
    >
      {label}
      <span
        aria-hidden="true"
        className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${
          isOn ? "bg-[#d97706]" : "bg-[#334155]"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-[#e6edf0] transition-transform ${
            isOn ? "translate-x-4" : ""
          }`}
        />
      </span>
    </button>
  );
}

function bestLine(best: RunRecord): string {
  return best.won
    ? `Best run: Warlord Kessra beaten! ${best.mechsDestroyed} mechs destroyed`
    : `Best run: ${best.battlesWon} of ${COMMANDERS.length} battles won`;
}

/** The save notice in one calm line. */
export function noticeLine(notice: SaveNotice, best: RunRecord | null): string {
  switch (notice) {
    case "reset":
      return best
        ? "Your save couldn't be read, so it started fresh. Your best run was kept."
        : "Your save couldn't be read, so it started fresh.";
    case "repaired":
      return "Part of your save couldn't be read, so it was repaired.";
    case "unsaved":
      return "Progress can't be saved right now: this browser's storage is full or blocked.";
    case "newer":
      return "This save is from a newer Hardpoint. Reload to update; nothing is saved until then.";
  }
}

export default function TitleScreen({
  isLoaded,
  run,
  best,
  notice = null,
  isQuickEnemy,
  isChatterOn,
  onNewRun,
  onContinue,
  onAbandon,
  onHowTo,
  onToggleQuick,
  onToggleChatter,
}: TitleScreenProps) {
  const isSoundOn = hardpointChannels.effects.useValue();
  const isOngoing = !!run && run.phase !== "over";
  return (
    <>
      {/* safe-area-ok: decorative lanes behind everything, nothing touchable */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex justify-center gap-[12%] opacity-[0.07]"
      >
        <div className="w-[12%] bg-[#7dd3fc]" />
        <div className="w-[12%] bg-[#7dd3fc]" />
        <div className="w-[12%] bg-[#7dd3fc]" />
      </div>
      <main
        data-testid="hp-title"
        className={`relative flex h-full flex-col items-center justify-center gap-5 overflow-y-auto text-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        <div className="hp-bob relative w-48 shrink-0 sm:w-64 [@media(max-height:760px)]:w-36">
          <Image
            src="/hardpoint-icons/icon-512-v1.png"
            alt=""
            width={512}
            height={512}
            priority
            className="rounded-[22%] shadow-[0_24px_60px_rgba(0,0,0,.55)] ring-2 ring-[#d97706]/60"
          />
          <div
            aria-hidden="true"
            className="hp-flash pointer-events-none absolute inset-0 rounded-[22%] bg-[radial-gradient(circle_at_70%_55%,rgba(255,193,69,.55),transparent_55%)]"
          />
        </div>
        <div className="hp-rise [animation-delay:150ms]">
          <h1
            className={`${DISPLAY} text-5xl font-black tracking-[0.06em] text-[#ffc145] drop-shadow-[0_3px_0_#7c4204] sm:text-6xl`}
          >
            HARDPOINT
          </h1>
          <p className="mt-2 text-lg font-semibold text-[#7dd3fc]">
            Six commanders. One Walker. Topple them all.
          </p>
        </div>
        <div
          className={`hp-rise flex w-full max-w-xs flex-col items-stretch gap-3 transition-opacity [animation-delay:300ms] ${
            isLoaded ? "" : "invisible"
          }`}
        >
          {isOngoing && run ? (
            <>
              <button
                type="button"
                data-testid="hp-continue"
                onClick={onContinue}
                className={`${AMBER_BUTTON} ${DISPLAY} flex min-h-16 flex-col items-center justify-center px-8 leading-tight font-bold`}
              >
                <span className="text-xl">Continue run</span>
                <span className="text-xs font-semibold opacity-80">
                  Battle {Math.min(run.stage + 1, COMMANDERS.length)} of{" "}
                  {COMMANDERS.length} · Walker {run.walker}/{run.walkerMax}
                </span>
              </button>
              <button
                type="button"
                data-testid="hp-abandon"
                onClick={onAbandon}
                className={`${GHOST_BUTTON} min-h-12 border-[#f87171]/50 text-base text-[#fca5a5]`}
              >
                Abandon run
              </button>
            </>
          ) : (
            <button
              type="button"
              data-testid="hp-new-run"
              onClick={onNewRun}
              className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 px-8 text-xl font-bold`}
            >
              New run
            </button>
          )}
          <button
            type="button"
            data-testid="hp-howto-open"
            onClick={onHowTo}
            className={`${GHOST_BUTTON} min-h-12 text-base`}
          >
            How to play
          </button>
          <div className="flex flex-col">
            <Switch
              label="Quick enemy turns"
              isOn={isQuickEnemy}
              testId="hp-quick"
              onToggle={onToggleQuick}
            />
            <Switch
              label="Commander chatter"
              isOn={isChatterOn}
              testId="hp-chatter"
              onToggle={onToggleChatter}
            />
            <Switch
              label="Sound"
              isOn={isSoundOn}
              testId="hp-sound"
              onToggle={() => hardpointChannels.effects.set(!isSoundOn)}
            />
          </div>
        </div>
        {isLoaded && notice && (
          <p
            role="status"
            data-testid="hp-save-notice"
            className="max-w-xs text-sm text-[#7dd3fc]/90"
          >
            {noticeLine(notice, best)}
          </p>
        )}
        {isLoaded && best && (
          <p
            data-testid="hp-title-best"
            className="text-sm font-semibold text-[#e6edf0]/70"
          >
            {bestLine(best)}
          </p>
        )}
        <Link
          href="/hardpoint/versions"
          className="hp-rise text-sm font-semibold text-[#ffc145] underline decoration-[#d97706] underline-offset-4 [animation-delay:450ms]"
        >
          What&apos;s new · v{HARDPOINT_VERSION}
        </Link>
      </main>
    </>
  );
}
