import { cardDef } from "@/lib/hardpoint/battle/cards";
import { FACTIONS, FACTION_IDS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { commanderById, surnameOf } from "@/lib/hardpoint/commander/commanders";
import { FILE_TOTALS, type ServiceFile } from "@/lib/hardpoint/file/file";
import { rankName } from "@/lib/hardpoint/ranked/ranks";
import { serviceTier, tierName } from "@/lib/hardpoint/service/records";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import type { WalkerWho } from "../art/art";
import Portrait, { PORTRAIT_FILL } from "../commander/Portrait";
import DeckCover from "../deck/DeckCover";
import FactionEmblem from "../faction/FactionEmblem";
import { NEON_VAR, factionStyle } from "../faction/factionStyle";
import FactionName from "../menu/FactionName";
import { HEADING, MUTED } from "../menu/look";
import PictureCard from "../menu/PictureCard";
import RankBadge from "../ranked/RankBadge";
import PrestigeMark from "../seasons/PrestigeMark";
import ServiceMark from "../service/ServiceMark";
import { DISPLAY, PANEL } from "../styles";
import MedalShelf from "./MedalShelf";

/** Whose file it is, for the top of it. */
export interface FileOwner {
  name: string;
  /** Over the name: "Another player", "House pilot"; nothing on yours. */
  kind?: string;
  faction: FactionId;
  rank: number;
  stage: WalkerStageId;
  /** Whose Walker to show. */
  who: WalkerWho;
}

interface FileViewProps {
  owner: FileOwner;
  file: ServiceFile;
  /** Yours: medals you don't have yet show as blanks. */
  isYours?: boolean;
}

const TITLE = `${HEADING} text-2xl md:text-3xl`;

/**
 * A service file (0.101.0), yours or anybody's: the same page for everyone,
 * so two can be held up against each other. Facts only.
 */
export default function FileView({
  owner,
  file,
  isYours = false,
}: FileViewProps) {
  return (
    <div
      data-testid="hp-file"
      className="grid gap-5 md:grid-cols-2 md:gap-x-8 md:gap-y-6"
    >
      <Owner owner={owner} />
      <div className="flex flex-col gap-5 md:gap-6">
        <Ladders file={file} />
        <Numbers file={file} />
      </div>
      <MedalShelf file={file} isYours={isYours} />
      <Cards file={file} faction={owner.faction} />
      <Collection file={file} />
      <Beaten file={file} />
    </div>
  );
}

function Owner({ owner }: { owner: FileOwner }) {
  return (
    <div
      className={`flex overflow-hidden rounded-[6px] border ${factionStyle(owner.faction).border} ${NEON_VAR[owner.faction]}`}
    >
      <PictureCard
        shows="walker"
        who={owner.who}
        stage={owner.stage}
        className="flex min-h-60 flex-1 md:min-h-80"
      >
        <div className="flex max-w-[62%] flex-1 flex-col items-start gap-1.5 p-4 md:p-5">
          {owner.kind && <p className={`text-sm ${MUTED}`}>{owner.kind}</p>}
          <h2
            data-testid="hp-file-name"
            className={`${HEADING} text-4xl break-words md:text-5xl`}
          >
            {owner.name}
          </h2>
          <span className="mt-auto flex items-center gap-2.5 text-base md:text-lg">
            <RankBadge
              rank={owner.rank}
              isLabelled={false}
              className="size-14 shrink-0 md:size-16"
            />
            <span className="flex flex-col leading-tight">
              <span className={`${HEADING} text-2xl md:text-3xl`}>
                {rankName(owner.rank)}
              </span>
              <FactionName
                faction={owner.faction}
                isFull
                className="text-sm md:text-base"
              />
            </span>
          </span>
        </div>
      </PictureCard>
    </div>
  );
}

/** The best rank ever reached with each faction, and the marks held. */
function Ladders({ file }: { file: ServiceFile }) {
  return (
    <section aria-labelledby="hp-file-ladders">
      <h3 id="hp-file-ladders" className={TITLE}>
        Highest rank
      </h3>
      <ul className="mt-2 grid grid-cols-4 gap-2">
        {FACTION_IDS.map((faction) => {
          const best = file.best[faction];
          const isJoined = best >= 0;
          return (
            <li
              key={faction}
              data-testid={`hp-file-best-${faction}`}
              data-rank={best}
              className={`flex min-w-0 flex-col items-center gap-1 rounded-[4px] border px-1 pt-2 pb-2.5 text-center ${NEON_VAR[faction]} ${
                isJoined
                  ? `${factionStyle(faction).border} bg-[#0a1017]/60`
                  : "border-dashed border-white/20"
              }`}
            >
              {isJoined ? (
                <RankBadge
                  rank={best}
                  isLabelled={false}
                  className="size-12 md:size-16"
                />
              ) : (
                <FactionEmblem
                  faction={faction}
                  className="my-2.5 size-7 opacity-30 md:my-4 md:size-8"
                />
              )}
              <span className="sr-only">{FACTIONS[faction].name}:</span>
              <span
                className={`${DISPLAY} w-full text-base leading-none font-semibold md:text-lg ${isJoined ? "" : MUTED}`}
              >
                {isJoined ? rankName(best) : "Not joined"}
              </span>
              <PrestigeMark marks={file.marks[faction]} size="small" />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Numbers({ file }: { file: ServiceFile }) {
  const { won, lost } = file.ranked;
  const fought = won + lost;
  const numbers = [
    { label: "Ranked wins", value: `${won}` },
    {
      label: "Win rate",
      value: fought > 0 ? `${Math.round((100 * won) / fought)}%` : "–",
    },
    { label: "Duels won", value: `${file.duels}` },
  ];
  return (
    <dl className="grid grid-cols-3 border-y border-white/15">
      {numbers.map(({ label, value }) => (
        <div key={label} className="flex flex-col-reverse gap-1 py-3">
          <dt className={`text-xs md:text-base ${MUTED}`}>{label}</dt>
          <dd
            className={`${DISPLAY} text-4xl leading-none font-bold tabular-nums md:text-5xl`}
          >
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** The cards that have been through the most, with what they earned. */
function Cards({ file, faction }: { file: ServiceFile; faction: FactionId }) {
  return (
    <section aria-labelledby="hp-file-cards">
      <h3 id="hp-file-cards" className={TITLE}>
        Longest serving
      </h3>
      {file.cards.length === 0 ? (
        <p className={`mt-2 text-base ${MUTED}`}>
          No card has seen a ranked battle or a duel yet.
        </p>
      ) : (
        <ul className="mt-2 grid grid-cols-3 gap-2.5">
          {file.cards.map(({ id, points }) => {
            const def = cardDef(id);
            const tier = serviceTier(points);
            const side = def.faction === "neutral" ? faction : def.faction;
            return (
              <li
                key={id}
                data-testid={`hp-file-card-${id}`}
                className={`relative aspect-[3/4] overflow-hidden rounded-[6px] border ${factionStyle(side).border} ${NEON_VAR[side]}`}
              >
                <DeckCover
                  card={id}
                  faction={side}
                  className="absolute inset-0"
                />
                {/* safe-area-ok: words on a card picture, never at the screen edge */}
                <span className="absolute inset-x-0 bottom-0 flex flex-col bg-[linear-gradient(to_top,rgba(5,8,12,.95)_55%,transparent)] px-2 pt-8 pb-2 leading-tight">
                  <span
                    className={`${DISPLAY} text-lg leading-none font-semibold md:text-2xl`}
                  >
                    {def.name}
                  </span>
                  <span
                    className={`mt-1 flex items-center gap-1 text-xs md:text-sm ${MUTED}`}
                  >
                    <ServiceMark
                      tier={tier}
                      isLabelled={false}
                      className="size-3.5 text-white"
                    />
                    {tierName(tier) ?? "New"}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** How much of everything there is to have. */
function Collection({ file }: { file: ServiceFile }) {
  const rows = [
    {
      id: "specials",
      label: "Special cards",
      have: file.specials.length,
      of: FILE_TOTALS.specials,
    },
    { id: "looks", label: "Looks", have: file.looks, of: FILE_TOTALS.looks },
    {
      id: "puzzles",
      label: "Puzzles solved",
      have: file.puzzles,
      of: FILE_TOTALS.puzzles,
    },
    {
      id: "yard",
      label: "Best Scrapyard run",
      have: file.yard,
      of: FILE_TOTALS.yard,
    },
  ];
  return (
    <section aria-labelledby="hp-file-collection">
      <h3 id="hp-file-collection" className={TITLE}>
        Collection
      </h3>
      <ul className={`mt-2 flex flex-col gap-3.5 p-4 ${PANEL}`}>
        {rows.map(({ id, label, have, of }) => (
          <li key={id} data-testid={`hp-file-${id}`} data-have={have}>
            <span className="flex items-baseline justify-between text-sm md:text-lg">
              {label}
              <span
                className={`${DISPLAY} text-xl leading-none font-semibold tabular-nums md:text-2xl`}
              >
                {have}
                <span className={MUTED}>/{of}</span>
              </span>
            </span>
            <svg
              viewBox="0 0 100 3"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="mt-1.5 h-[3px] w-full"
            >
              <rect width={100} height={3} className="fill-white/15" />
              <rect
                width={(100 * Math.min(have, of)) / of}
                height={3}
                className="fill-[var(--hp-neon,#f2c14e)]"
              />
            </svg>
          </li>
        ))}
        <li className="flex items-baseline justify-between border-t border-white/15 pt-3 text-sm md:text-lg">
          Decorated cards
          <span
            data-testid="hp-file-decorated"
            className={`${DISPLAY} text-xl leading-none font-semibold tabular-nums md:text-2xl`}
          >
            {file.decorated}
          </span>
        </li>
      </ul>
    </section>
  );
}

/** Everyone they have brought down, by face. */
function Beaten({ file }: { file: ServiceFile }) {
  return (
    <section aria-labelledby="hp-file-beaten" className="pb-2 md:col-span-2">
      <h3
        id="hp-file-beaten"
        className={`${TITLE} flex items-baseline justify-between`}
      >
        Commanders beaten
        <span
          data-testid="hp-file-beaten-count"
          className="text-xl tabular-nums md:text-2xl"
        >
          {file.beaten.length}
          <span className={MUTED}>/{FILE_TOTALS.commanders}</span>
        </span>
      </h3>
      {file.beaten.length === 0 ? (
        <p className={`mt-2 text-base ${MUTED}`}>Nobody yet.</p>
      ) : (
        <ul className="mt-2 grid grid-cols-4 gap-2 md:grid-cols-8">
          {file.beaten.map((id) => {
            const commander = commanderById(id);
            return (
              <li key={id} className="min-w-0">
                <span
                  className={`relative block aspect-[4/5] overflow-hidden rounded-[4px] border ${factionStyle(commander.faction).border}`}
                >
                  <Portrait id={id} className={PORTRAIT_FILL} />
                </span>
                <span
                  className={`${DISPLAY} mt-1 block truncate text-center text-base leading-tight font-semibold md:text-lg`}
                >
                  {surnameOf(commander)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
