"use client";

import { Pencil } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import {
  type CommanderId,
  OPPONENTS,
  surnameOf,
} from "@/lib/hardpoint/commander/commanders";
import { LESSON_COUNT } from "@/lib/hardpoint/drills/drills";
import { isTrainingOver } from "@/lib/hardpoint/drills/progress";
import { rankName, starsFor } from "@/lib/hardpoint/ranked/ranks";
import type { PilotBody } from "@/lib/hardpoint/costar/costars";
import type { SaveData } from "@/lib/hardpoint/save";
import { walkerNameOf } from "@/lib/hardpoint/walker/names";
import { serviceRecord } from "@/lib/hardpoint/walker/service";
import {
  STAGE_INFO,
  WALKER_STAGES,
  walkerStage,
} from "@/lib/hardpoint/walker/stages";
import { hasTrophy, TROPHIES } from "@/lib/hardpoint/walker/trophies";
import { stageArt } from "../art/art";
import Picture from "../art/Picture";
import Portrait, { PORTRAIT_FILL } from "../commander/Portrait";
import { FOCUS, HEADING, MUTED } from "../menu/look";
import ScreenHeader from "../menu/ScreenHeader";
import RankBadge from "../ranked/RankBadge";
import StarRow from "../ranked/StarRow";
import PrestigeMark from "../seasons/PrestigeMark";
import { DISPLAY, SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "../styles";
import HangarStage from "./HangarStage";
import RenameDialog from "./RenameDialog";
import type { HangarInsets, HangarSubject } from "./HangarStage";

interface HangarProps {
  save: SaveData;
  faction: FactionId;
  onRename: (name: string) => void;
  /** Puts on a trophy you have, or takes it off (null). */
  onWear: (trophy: CommanderId | null) => void;
  /** Fly as her or him (0.63.0). */
  onPilot: (body: PilotBody) => void;
  /** Tells where your Walker came from again (0.66.0). */
  onOrigin: () => void;
  onBack: () => void;
}

const SUBJECTS: readonly { id: HangarSubject; label: string }[] = [
  { id: "walker", label: "Walker" },
  { id: "you", label: "You" },
];

/**
 * The Hangar (0.42.0): your Walker and you, full screen, to turn and zoom.
 * What each is sits in a panel under them (beside them on a wide screen).
 * Looks and facts only: nothing here changes a battle.
 */
export default function Hangar({
  save,
  faction,
  onRename,
  onWear,
  onPilot,
  onOrigin,
  onBack,
}: HangarProps) {
  const [subject, setSubject] = useState<HangarSubject>("walker");
  const [isRenaming, setIsRenaming] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [insets, setInsets] = useState<HangarInsets>({
    top: 64,
    right: 0,
    bottom: 220,
    left: 0,
  });
  const stage = walkerStage(save);
  const name = walkerNameOf(save);

  /** The camera frames whoever is shown in what the panel leaves free. */
  const measure = useCallback(() => {
    const root = rootRef.current?.getBoundingClientRect();
    const head = headRef.current?.getBoundingClientRect();
    const panel = panelRef.current?.getBoundingClientRect();
    if (!root || !head || !panel) return;
    const isWide = root.width > root.height;
    setInsets({
      top: isWide ? 16 : head.bottom - root.top,
      right: 0,
      bottom: isWide ? 16 : root.bottom - panel.top,
      left: isWide ? panel.right - root.left : 0,
    });
  }, []);

  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    for (const ref of [rootRef, headRef, panelRef]) {
      if (ref.current) observer.observe(ref.current);
    }
    return () => observer.disconnect();
  }, [measure]);

  const closeRename = useCallback(() => setIsRenaming(false), []);

  return (
    <main
      ref={rootRef}
      data-testid="hp-hangar"
      data-subject={subject}
      className="relative h-full w-full overflow-hidden"
    >
      <HangarStage
        faction={faction}
        stage={stage}
        trophy={save.trophy}
        pilot={save.pilot ?? "him"}
        subject={subject}
        insets={insets}
        label={
          subject === "walker"
            ? `${name}, your Walker: ${STAGE_INFO[stage].name}`
            : `You, in your helmet and flight suit, flying as ${save.pilot === "her" ? "her" : "him"}`
        }
      />
      {/* Dark under the words: the floor shines. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[42%] bg-[linear-gradient(to_top,rgba(6,10,15,.8)_30%,rgba(6,10,15,.45)_62%,transparent)] landscape:inset-y-0 landscape:right-auto landscape:left-0 landscape:h-full landscape:w-[48%] landscape:bg-[linear-gradient(to_right,rgba(6,10,15,.78)_30%,rgba(6,10,15,.4)_65%,transparent)]" />
      <div
        className={`pointer-events-none relative flex h-full flex-col justify-between landscape:w-[min(27rem,44%)] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        <div ref={headRef} className="pointer-events-auto">
          <ScreenHeader title="Hangar" onBack={onBack}>
            <div
              role="tablist"
              aria-label="Who to look at"
              className="flex shrink-0 rounded-[4px] border border-white/25 bg-[#0a1017]/60 backdrop-blur-sm"
            >
              {SUBJECTS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`hp-hangar-tab-${id}`}
                  aria-selected={subject === id}
                  aria-controls="hp-hangar-panel"
                  data-testid={`hp-hangar-${id}`}
                  onClick={() => setSubject(id)}
                  className={`${DISPLAY} min-h-11 touch-manipulation px-4 text-xl font-semibold transition-colors hp-big:min-h-14 hp-big:px-6 hp-big:text-2xl ${FOCUS} ${
                    subject === id
                      ? "bg-[var(--hp-neon,#f2c14e)] text-[#071018]"
                      : "text-[#c3cad4]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </ScreenHeader>
        </div>
        <div
          ref={panelRef}
          role="tabpanel"
          id="hp-hangar-panel"
          aria-labelledby={`hp-hangar-tab-${subject}`}
          className="pointer-events-auto w-full max-w-md self-center landscape:self-start"
        >
          {subject === "walker" ? (
            <WalkerPanel
              name={name}
              stage={stage}
              vs={save.vs}
              trophy={save.trophy}
              onWear={onWear}
              onRename={() => setIsRenaming(true)}
              onOrigin={onOrigin}
            />
          ) : (
            <YouPanel save={save} faction={faction} onPilot={onPilot} />
          )}
        </div>
      </div>
      {isRenaming && (
        <RenameDialog
          name={save.walkerName}
          onSave={(next) => {
            setIsRenaming(false);
            onRename(next);
          }}
          onCancel={closeRename}
        />
      )}
    </main>
  );
}

interface WalkerPanelProps {
  name: string;
  stage: (typeof WALKER_STAGES)[number];
  vs: SaveData["vs"];
  trophy: CommanderId | null;
  onWear: (trophy: CommanderId | null) => void;
  onRename: () => void;
  onOrigin: () => void;
}

/**
 * Its name, how far it is rebuilt, what the next rebuild takes, and the
 * trophies: every commander's part, the ones you haven't won dimmed and
 * saying who to beat.
 */
function WalkerPanel({
  name,
  stage,
  vs,
  trophy,
  onWear,
  onRename,
  onOrigin,
}: WalkerPanelProps) {
  const at = WALKER_STAGES.indexOf(stage);
  // The ones you have first; the order holds while you dress it.
  const trophies = [
    ...OPPONENTS.filter((c) => hasTrophy(vs, c.id)),
    ...OPPONENTS.filter((c) => !hasTrophy(vs, c.id)),
  ];
  return (
    <>
      <button
        type="button"
        data-testid="hp-rename-open"
        aria-label={`Rename ${name}`}
        onClick={onRename}
        className={`flex min-h-11 max-w-full touch-manipulation items-center gap-3 rounded-[4px] text-left ${FOCUS}`}
      >
        <span
          data-testid="hp-hangar-name"
          className={`${HEADING} min-w-0 truncate py-1 text-5xl hp-big:text-6xl`}
        >
          {name}
        </span>
        <Pencil
          aria-hidden="true"
          strokeWidth={1.75}
          className="size-5 shrink-0 text-[#a9b4c2] hp-big:size-6"
        />
      </button>
      <ol
        aria-label="How far it is rebuilt"
        className="mt-3 grid grid-cols-5 gap-1.5"
      >
        {WALKER_STAGES.map((id, i) => (
          <li
            key={id}
            aria-current={i === at ? "step" : undefined}
            className="min-w-0"
          >
            <span
              className={`block h-[3px] ${
                i <= at ? "bg-[var(--hp-neon,#f2c14e)]" : "bg-white/15"
              }`}
            />
            <span
              className={`mt-1.5 block truncate text-xs hp-big:text-base ${
                i === at ? "font-semibold text-white" : MUTED
              }`}
            >
              {STAGE_INFO[id].name}
            </span>
          </li>
        ))}
      </ol>
      <p
        data-testid="hp-hangar-next"
        className={`mt-3 text-sm hp-big:text-lg ${MUTED}`}
      >
        {STAGE_INFO[stage].next}
      </p>
      <button
        type="button"
        data-testid="hp-origin-open"
        onClick={onOrigin}
        className={`mt-2 flex min-h-11 touch-manipulation items-center gap-1 rounded-[2px] text-sm text-white underline decoration-white/30 underline-offset-4 hp-big:text-lg ${FOCUS}`}
      >
        Where she came from
      </button>
      {/* Edge to edge on a phone, so a row cut short reads as "more". */}
      <ul
        aria-label="Trophies"
        data-testid="hp-trophies"
        className="-mx-4 mt-3 flex snap-x scroll-px-4 gap-2 overflow-x-auto overscroll-x-contain px-4 pb-1 [scrollbar-width:none] landscape:mr-0 landscape:pr-0 [&::-webkit-scrollbar]:hidden"
      >
        {trophies.map((commander) => {
          const { id } = commander;
          const isWon = hasTrophy(vs, id);
          const isWorn = trophy === id;
          return (
            <li key={id} className="shrink-0 snap-start">
              <button
                type="button"
                data-testid={`hp-trophy-${id}`}
                aria-pressed={isWorn}
                disabled={!isWon}
                aria-label={
                  isWon
                    ? `${TROPHIES[id].name}, from ${commander.name}`
                    : `${TROPHIES[id].name}: beat ${commander.name}`
                }
                onClick={() => onWear(isWorn ? null : id)}
                className={`flex w-[5.25rem] touch-manipulation flex-col gap-1 rounded-[6px] text-left hp-big:w-28 ${FOCUS}`}
              >
                <span
                  className={`relative block h-14 w-full overflow-hidden rounded-[6px] border hp-big:h-20 [@media(max-height:480px)]:h-10 ${
                    isWorn
                      ? "border-[var(--hp-neon,#f2c14e)] ring-1 ring-[var(--hp-neon,#f2c14e)]"
                      : "border-white/15"
                  }`}
                >
                  <Picture
                    src={stageArt(id, isWon)}
                    width={1040}
                    height={1120}
                    isLazy
                    className={`absolute top-[-8%] left-1/2 h-auto w-[150%] max-w-none -translate-x-1/2 ${
                      isWon ? "" : "opacity-45"
                    }`}
                  />
                </span>
                <span
                  className={`block w-full truncate text-xs hp-big:text-base ${
                    isWon ? "text-white" : MUTED
                  }`}
                >
                  {isWon ? TROPHIES[id].name : `Beat ${surnameOf(commander)}`}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

interface YouPanelProps {
  save: SaveData;
  faction: FactionId;
  onPilot: (body: PilotBody) => void;
}

/** Your rank, your record, and the commanders you know best. */
function YouPanel({ save, faction, onPilot }: YouPanelProps) {
  const isRanked = isTrainingOver(save.drills);
  const ladder = save.career.ladders[faction];
  const marks = save.seasons.marks[faction];
  const { bestAgainst, worstAgainst, beaten } = serviceRecord(save.vs);
  const { wins, losses } = save.stats;
  return (
    <>
      <div className="flex items-center gap-3">
        {isRanked && (
          <RankBadge
            rank={ladder.rank}
            className="size-16 shrink-0 hp-big:size-20"
          />
        )}
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <h2
              data-testid="hp-hangar-rank"
              className={`${HEADING} truncate text-4xl hp-big:text-5xl`}
            >
              {isRanked ? rankName(ladder.rank) : "In training"}
            </h2>
            {marks > 0 && <PrestigeMark marks={marks} size="small" />}
          </div>
          {isRanked ? (
            <div className="flex items-center gap-3">
              <StarRow filled={ladder.stars} total={starsFor(ladder.rank)} />
              <span className={`truncate text-sm hp-big:text-lg ${MUTED}`}>
                {FACTIONS[faction].name}
              </span>
            </div>
          ) : (
            <p className={`text-sm hp-big:text-lg ${MUTED}`}>
              {save.drills.cleared} of {LESSON_COUNT} lessons done
            </p>
          )}
        </div>
      </div>
      <PilotSwitch body={save.pilot ?? "him"} onPick={onPilot} />
      <dl className="mt-4 grid grid-cols-[1fr_1fr_1.7fr] border-y border-white/15">
        {[
          { label: "Won", value: `${wins}` },
          { label: "Lost", value: `${losses}` },
          {
            label: "Commanders beaten",
            value: `${beaten}/${OPPONENTS.length}`,
          },
        ].map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse py-2">
            <dt className={`text-xs hp-big:text-base ${MUTED}`}>{label}</dt>
            <dd
              className={`${DISPLAY} text-3xl leading-none font-bold hp-big:text-4xl`}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {(bestAgainst || worstAgainst) && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          {[
            {
              tally: bestAgainst,
              says: "You beat most",
              one: "win",
              many: "wins",
            },
            {
              tally: worstAgainst,
              says: "Beats you most",
              one: "loss",
              many: "losses",
            },
          ].map(({ tally, says, one, many }) =>
            tally ? (
              <div key={says} className="flex min-w-0 items-center gap-2.5">
                <span className="relative h-14 w-11 shrink-0 overflow-hidden rounded-[6px] border border-white/15">
                  <Portrait id={tally.commander.id} className={PORTRAIT_FILL} />
                </span>
                <span className="min-w-0">
                  <span
                    className={`block truncate text-xs hp-big:text-base ${MUTED}`}
                  >
                    {says}
                  </span>
                  <span
                    className={`${DISPLAY} block truncate text-xl leading-tight font-semibold hp-big:text-2xl`}
                  >
                    {surnameOf(tally.commander)}
                  </span>
                  <span className={`block text-xs hp-big:text-base ${MUTED}`}>
                    {tally.count} {tally.count === 1 ? one : many}
                  </span>
                </span>
              </div>
            ) : (
              <span key={says} />
            )
          )}
        </div>
      )}
    </>
  );
}

interface PilotSwitchProps {
  body: PilotBody;
  onPick: (body: PilotBody) => void;
}

const BODIES: readonly { id: PilotBody; label: string }[] = [
  { id: "her", label: "Her" },
  { id: "him", label: "Him" },
];

/** Who climbs into the Walker (0.63.0): looks only, nothing in a battle. */
function PilotSwitch({ body, onPick }: PilotSwitchProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Fly as"
      className="mt-4 flex items-center gap-3"
    >
      <span className={`text-sm hp-big:text-lg ${MUTED}`}>Fly as</span>
      <div className="flex gap-1.5">
        {BODIES.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={body === id}
            data-testid={`hp-pilot-${id}`}
            onClick={() => body !== id && onPick(id)}
            className={`min-h-11 min-w-16 touch-manipulation rounded-[4px] border px-4 text-sm font-semibold hp-big:text-lg ${FOCUS} ${
              body === id
                ? "border-[var(--hp-neon,#f2c14e)] text-white"
                : "border-white/15 text-[#a9b4c2]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
