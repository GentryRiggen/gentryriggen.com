"use client";

import { useRef, useState } from "react";
import { RULES, cardDef } from "@/lib/hardpoint/battle/cards";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { CardId, FactionId } from "@/lib/hardpoint/battle/types";
import { commanderById } from "@/lib/hardpoint/commander/commanders";
import type { DeckChoice } from "@/lib/hardpoint/deck/choices";
import { deckStats } from "@/lib/hardpoint/deck/stats";
import { offerFor } from "@/lib/hardpoint/draft/offers";
import { draftFoe } from "@/lib/hardpoint/draft/run";
import {
  DRAFT,
  type DraftResult,
  type DraftRun,
  type DraftState,
  draftScrap,
  isDrafted,
} from "@/lib/hardpoint/draft/state";
import { NO_RECORD } from "@/lib/hardpoint/match";
import CardFace from "../battle/CardFace";
import { SideFactionProvider } from "../battle/PaintContext";
import CostCurve from "../deck/CostCurve";
import DeckView from "../deck/DeckView";
import { NEON_VAR, factionStyle } from "../faction/factionStyle";
import ConfirmDialog from "../menu/ConfirmDialog";
import FactionName from "../menu/FactionName";
import { FOCUS, HEADING, MUTED, TEXT_BUTTON } from "../menu/look";
import PictureCard from "../menu/PictureCard";
import ScreenHeader from "../menu/ScreenHeader";
import SharpnessPips from "../ranked/SharpnessPips";
import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";

interface ScrapyardProps {
  draft: DraftState;
  /** Your unlocked factions: a run may be any of them. */
  factions: readonly FactionId[];
  /** The faction picked first for a new run. */
  faction: FactionId;
  scrap: number;
  onStart: (faction: FactionId) => void;
  /** `at`: the pick the screen showed (0 first). */
  onTake: (card: CardId, at: number) => void;
  onFight: () => void;
  /** Ends the run now (asked first, here). */
  onRetire: () => void;
  /** The last run's result has been seen. */
  onDone: () => void;
  onBack: () => void;
}

const SCREEN = `relative flex h-full w-full justify-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`;
const COLUMN =
  "flex h-full w-full max-w-md flex-col gap-3 sm:max-w-xl hp-big:max-w-3xl hp-big:gap-5";
const PRIMARY = `${AMBER_BUTTON} ${DISPLAY} min-h-14 w-full shrink-0 text-[1.75rem] font-semibold disabled:opacity-40 hp-big:min-h-16 hp-big:text-3xl`;

/** A drafted deck as "See deck" shows it. */
function deckOf(faction: FactionId, cards: readonly CardId[]): DeckChoice {
  return {
    ref: faction,
    name: "Scrapyard deck",
    faction,
    cards,
    record: NO_RECORD,
    isStarter: false,
    isReady: cards.length === DRAFT.picks,
    problem: null,
    cover: null,
  };
}

/** "1 win", "3 wins". */
const wins = (n: number) => `${n} ${n === 1 ? "win" : "wins"}`;

/** Wins and losses as marks: filled for each one had. */
function RunMarks({ wins: won, losses }: { wins: number; losses: number }) {
  return (
    <div
      data-testid="hp-draft-marks"
      data-wins={won}
      data-losses={losses}
      className="flex flex-wrap items-center gap-x-6 gap-y-2"
    >
      <div className="flex flex-col gap-1.5">
        <span className={`text-sm ${MUTED}`}>
          Wins {won} of {DRAFT.wins}
        </span>
        <span className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: DRAFT.wins }, (_, i) => (
            <span
              key={i}
              className={`block h-5 w-3.5 skew-x-[-12deg] rounded-[2px] hp-big:h-7 hp-big:w-5 ${
                i < won
                  ? "bg-[var(--hp-neon,#f2c14e)]"
                  : "border border-white/25"
              }`}
            />
          ))}
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className={`text-sm ${MUTED}`}>
          Losses {losses} of {DRAFT.losses}
        </span>
        <span className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: DRAFT.losses }, (_, i) => (
            <span
              key={i}
              className={`block h-5 w-3.5 skew-x-[-12deg] rounded-[2px] hp-big:h-7 hp-big:w-5 ${
                i < losses ? "bg-[#ff5a4e]" : "border border-white/25"
              }`}
            />
          ))}
        </span>
      </div>
    </div>
  );
}

/** Mechs, orders and the cost curve of a deck so far, and See deck. */
function DeckLine({
  faction,
  cards,
  testId,
}: {
  faction: FactionId;
  cards: readonly CardId[];
  testId: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const stats = deckStats(cards);
  return (
    <div
      data-testid={testId}
      className="flex shrink-0 items-end justify-between gap-3 border-y border-white/15 py-2"
    >
      <dl className="flex gap-4">
        <div className="flex flex-col gap-0.5">
          <dt className={`text-xs ${MUTED}`}>Mechs</dt>
          <dd
            data-testid={`${testId}-mechs`}
            className={`${DISPLAY} text-2xl leading-none font-bold text-white tabular-nums`}
          >
            {stats.mechs}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className={`text-xs ${MUTED}`}>Orders</dt>
          <dd
            className={`${DISPLAY} text-2xl leading-none font-bold text-white tabular-nums`}
          >
            {stats.orders}
          </dd>
        </div>
      </dl>
      <CostCurve cards={cards} testId={`${testId}-curve`} />
      <button
        ref={button}
        type="button"
        data-testid={`${testId}-see`}
        disabled={cards.length === 0}
        onClick={() => setIsOpen(true)}
        className={`${TEXT_BUTTON} -mr-2 min-h-11 px-2 text-sm disabled:opacity-40 hp-big:text-base`}
      >
        See deck
      </button>
      {isOpen && (
        <DeckView
          deck={deckOf(faction, cards)}
          returnTo={() => button.current}
          onClose={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}

/** Retire run, asked first: ends the run now, paying for its wins. */
function RetireButton({
  run,
  onRetire,
  className = "",
}: {
  run: DraftRun;
  onRetire: () => void;
  className?: string;
}) {
  const [isAsking, setIsAsking] = useState(false);
  return (
    <>
      <button
        type="button"
        data-testid="hp-draft-retire"
        onClick={() => setIsAsking(true)}
        className={`${TEXT_BUTTON} min-h-11 shrink-0 px-1 text-sm hp-big:text-base ${className}`}
      >
        Retire run
      </button>
      {isAsking && (
        <ConfirmDialog
          title="Retire this run?"
          body={
            isDrafted(run)
              ? `It ends now and pays ${draftScrap(run.wins)} Scrap for ${wins(run.wins)}. The deck goes back to the wreckage.`
              : "It ends now, before a battle, and pays nothing. The cards go back to the wreckage."
          }
          confirmLabel="Retire run"
          cancelLabel="Keep going"
          onConfirm={() => {
            setIsAsking(false);
            onRetire();
          }}
          onCancel={() => setIsAsking(false)}
        />
      )}
    </>
  );
}

/** No run: how it works, your best, a faction, Start a run. */
function StartView({
  draft,
  factions,
  faction,
  onStart,
}: Pick<ScrapyardProps, "draft" | "factions" | "faction" | "onStart">) {
  const [picked, setPicked] = useState<FactionId>(
    factions.includes(faction) ? faction : factions[0]
  );
  return (
    <>
      <div className="-mt-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-2">
        <p className="text-base leading-snug text-[#c3cad4] hp-big:text-xl">
          Wrecks from every front end up here. Build a deck from what&apos;s in
          them: {DRAFT.picks} picks, one card of three each time, special and
          combo cards included. Then fight until {DRAFT.wins} wins or{" "}
          {DRAFT.losses} losses.
        </p>
        <p className={`text-sm leading-snug hp-big:text-base ${MUTED}`}>
          Free to enter. Each win pays {DRAFT.scrapPerWin} Scrap when the run
          ends, and {DRAFT.wins} wins pay {DRAFT.fullRunBonus} more.
        </p>
        <p data-testid="hp-draft-best" className="text-sm hp-big:text-base">
          {draft.runs > 0
            ? `Best run: ${wins(draft.best)} · Runs: ${draft.runs}`
            : "No runs yet"}
        </p>
        <div
          role="radiogroup"
          aria-label="Faction for this run"
          className="grid grid-cols-2 gap-2 hp-big:gap-3"
        >
          {factions.map((f) => {
            const isPicked = f === picked;
            return (
              <button
                key={f}
                type="button"
                role="radio"
                aria-checked={isPicked}
                data-testid={`hp-draft-faction-${f}`}
                onClick={() => setPicked(f)}
                className={`${FOCUS} ${NEON_VAR[f]} flex min-h-16 touch-manipulation flex-col items-start justify-center gap-1 rounded-[6px] border bg-[#0a1017]/75 px-3 py-2 text-left backdrop-blur-sm ${
                  isPicked ? factionStyle(f).border : "border-white/15"
                }`}
              >
                <FactionName faction={f} isFull />
                <span className={`text-xs ${MUTED}`}>
                  {FACTIONS[f].traitName}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <button
        type="button"
        data-testid="hp-draft-start"
        onClick={() => onStart(picked)}
        className={PRIMARY}
      >
        Start a run
      </button>
    </>
  );
}

/** One pick of the draft: three cards, take one. */
function PickView({
  run,
  onTake,
}: {
  run: DraftRun;
  onTake: (card: CardId, at: number) => void;
}) {
  const offer = offerFor(run);
  const n = run.picks.length;
  const [picked, setPicked] = useState<{ at: number; id: CardId } | null>(null);
  // A pick taken: the next one starts with nothing chosen.
  const chosen = picked?.at === n ? picked.id : null;
  return (
    <>
      <div className="flex shrink-0 items-baseline justify-between gap-3">
        <p
          data-testid="hp-draft-pickno"
          data-pick={n + 1}
          className={`${HEADING} text-2xl hp-big:text-4xl`}
        >
          Pick {n + 1} of {DRAFT.picks}
        </p>
        <FactionName faction={run.faction} isFull />
      </div>
      <DeckLine
        faction={run.faction}
        cards={run.picks}
        testId="hp-draft-deck"
      />
      <div
        role="radiogroup"
        aria-label="Cards to take"
        className="-mx-1 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-1 hp-big:grid hp-big:flex-none hp-big:grid-cols-3 hp-big:gap-4 [@media(max-height:480px)]:grid [@media(max-height:480px)]:grid-cols-3"
      >
        {offer.map((id) => {
          const def = cardDef(id);
          const isPicked = id === chosen;
          const had = run.picks.filter((c) => c === id).length;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={isPicked}
              aria-label={`${def.name}. ${def.rule}`}
              data-testid={`hp-draft-offer-${id}`}
              onClick={() => setPicked({ at: n, id })}
              className={`${FOCUS} flex w-full shrink-0 touch-manipulation items-center gap-3 rounded-[6px] border bg-[#0a1017]/75 p-2 text-left backdrop-blur-sm transition-[border-color,opacity] hp-big:h-full hp-big:flex-col hp-big:items-stretch hp-big:p-3 ${
                isPicked ? "border-[var(--hp-neon,#f2c14e)]" : "border-white/15"
              } ${chosen && !isPicked ? "opacity-60" : ""}`}
            >
              <span className="relative block aspect-[3/4] w-[5.25rem] shrink-0 hp-big:w-full [@media(max-height:700px)]:w-[4.6rem] [@media(max-height:480px)]:w-14">
                <span className="contents hp-big:hidden">
                  <CardFace unit={id} size="hand" owner={null} />
                </span>
                <span className="absolute inset-0 hidden hp-big:block">
                  <CardFace unit={id} size="large" owner={null} />
                </span>
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span
                  className={`${HEADING} text-xl hp-big:text-2xl [@media(max-height:480px)]:text-base`}
                >
                  {def.name}
                </span>
                <span
                  className={`text-sm leading-snug hp-big:text-base [@media(max-height:480px)]:text-xs ${MUTED}`}
                >
                  {def.rule}
                </span>
                {had > 0 && (
                  <span className="text-xs text-[var(--hp-neon,#f2c14e)] hp-big:text-sm">
                    {had} in your deck
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        data-testid="hp-draft-take"
        disabled={!chosen}
        onClick={() => chosen && onTake(chosen, n)}
        className={PRIMARY}
      >
        {chosen ? `Take the ${cardDef(chosen).name}` : "Pick one"}
      </button>
    </>
  );
}

/** Between battles: the marks, the next opponent, Fight. */
function RunView({
  run,
  onFight,
  onRetire,
}: {
  run: DraftRun;
  onFight: () => void;
  onRetire: () => void;
}) {
  const next = draftFoe(run);
  const foe = commanderById(next.commander);
  const tone = factionStyle(next.faction);
  const { sharpness } = next;
  return (
    <>
      <div className="-mt-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-2">
        <RunMarks wins={run.wins} losses={run.losses} />
        <DeckLine
          faction={run.faction}
          cards={run.picks}
          testId="hp-draft-run-deck"
        />
        <section
          data-testid="hp-draft-foe"
          data-commander={next.commander}
          data-faction={next.faction}
          data-rank={next.rank}
          aria-label="Next opponent"
          className={`flex shrink-0 flex-col overflow-hidden rounded-[6px] border ${tone.border}`}
        >
          <PictureCard
            who={next.commander}
            shows="walker"
            className="flex min-h-60 flex-1 flex-col hp-big:min-h-[22rem]"
          >
            <div className="flex max-w-[62%] flex-1 flex-col items-start gap-1 p-4 hp-big:p-5">
              <p className={`text-sm ${MUTED}`}>Next opponent</p>
              <p className={`${HEADING} text-3xl hp-big:text-5xl`}>
                {foe.name}
              </p>
              <p className="mt-1 text-sm hp-big:text-base">
                <FactionName
                  faction={next.faction}
                  isFull
                  className="text-[1em]"
                />
              </p>
              <div className="mt-auto flex flex-col gap-1.5 pt-3 text-sm leading-tight">
                <span
                  data-testid="hp-draft-foe-sharpness"
                  data-pips={sharpness.pips}
                  className="flex items-center gap-2.5"
                >
                  <SharpnessPips pips={sharpness.pips} />
                  {sharpness.label}
                </span>
                {sharpness.walkerHull !== RULES.walkerHull && (
                  <span>Walker {sharpness.walkerHull} hull</span>
                )}
              </div>
            </div>
          </PictureCard>
        </section>
        <RetireButton run={run} onRetire={onRetire} className="self-start" />
      </div>
      <button
        type="button"
        data-testid="hp-draft-fight"
        onClick={onFight}
        className={PRIMARY}
      >
        Fight
      </button>
    </>
  );
}

/** The run is over: what it came to. */
function ResultView({
  result,
  scrap,
  onDone,
}: {
  result: DraftResult;
  scrap: number;
  onDone: () => void;
}) {
  const isFull = result.wins >= DRAFT.wins;
  return (
    <>
      <div
        data-testid="hp-draft-result"
        data-wins={result.wins}
        data-scrap={result.scrap}
        className="-mt-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-2"
      >
        <div className="flex flex-col gap-1">
          <p className={`text-sm hp-big:text-base ${MUTED}`}>
            {isFull ? "A full run" : result.isRetired ? "Retired" : "Run over"}
          </p>
          <p className={`${HEADING} hp-land text-6xl hp-big:text-8xl`}>
            {wins(result.wins)}
          </p>
          {result.isBest && (
            <p
              data-testid="hp-draft-result-best"
              className="text-sm text-[var(--hp-neon,#f2c14e)] hp-big:text-base"
            >
              Your best run yet
            </p>
          )}
        </div>
        <RunMarks wins={result.wins} losses={result.losses} />
        <p
          data-testid="hp-draft-result-scrap"
          className="flex items-baseline gap-3 border-y border-white/15 py-3"
        >
          <span
            className={`${DISPLAY} text-4xl leading-none font-bold text-white tabular-nums`}
          >
            +{result.scrap}
          </span>
          <span className="text-base">
            Scrap
            {isFull ? `, ${DRAFT.fullRunBonus} of it for a full run` : ""}
          </span>
          <span className={`ml-auto text-sm ${MUTED}`}>You have {scrap}</span>
        </p>
        <DeckLine
          faction={result.faction}
          cards={result.cards}
          testId="hp-draft-result-deck"
        />
      </div>
      <button
        type="button"
        data-testid="hp-draft-done"
        autoFocus
        onClick={onDone}
        className={PRIMARY}
      >
        Done
      </button>
    </>
  );
}

/**
 * The Scrapyard (0.90.0): draft a deck one card of three at a time, then
 * fight until seven wins or three losses. One screen in four states: no
 * run, a pick, between battles, and a run's result.
 */
export default function Scrapyard({
  draft,
  factions,
  faction,
  scrap,
  onStart,
  onTake,
  onFight,
  onRetire,
  onDone,
  onBack,
}: ScrapyardProps) {
  const { run, last } = draft;
  const phase = last
    ? "result"
    : !run
      ? "start"
      : isDrafted(run)
        ? "run"
        : "pick";
  const shown = last?.faction ?? run?.faction ?? faction;
  return (
    <SideFactionProvider value={shown}>
      <main
        data-testid="hp-scrapyard"
        data-phase={phase}
        className={`${SCREEN} ${NEON_VAR[shown]}`}
      >
        <div className={COLUMN}>
          <ScreenHeader title="Scrapyard" onBack={onBack}>
            {/* During the draft the way out is up here, so the three cards
                and Take fit a small phone; between battles it is under the
                opponent. */}
            {phase === "pick" && run && (
              <RetireButton run={run} onRetire={onRetire} />
            )}
            {phase === "run" && (
              <span className={`shrink-0 text-sm ${MUTED}`}>Scrap {scrap}</span>
            )}
          </ScreenHeader>
          {phase === "result" && last ? (
            <ResultView result={last} scrap={scrap} onDone={onDone} />
          ) : phase === "pick" && run ? (
            <PickView run={run} onTake={onTake} />
          ) : phase === "run" && run ? (
            <RunView run={run} onFight={onFight} onRetire={onRetire} />
          ) : (
            <StartView
              draft={draft}
              factions={factions}
              faction={faction}
              onStart={onStart}
            />
          )}
        </div>
      </main>
    </SideFactionProvider>
  );
}

/** "2 wins, 1 loss": the run so far, for the matchup. */
export function runRecord(run: DraftRun | null): string {
  if (!run) return "";
  return `${wins(run.wins)}, ${run.losses} ${run.losses === 1 ? "loss" : "losses"}`;
}

/** The run in words, for the pause menu. */
export function runLabel(run: DraftRun | null): string {
  return run ? `Scrapyard · ${runRecord(run)}` : "Scrapyard";
}
