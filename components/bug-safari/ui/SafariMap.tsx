import { placeUrl, trickUrl } from "@/lib/bug-safari/art";
import GameMenuButton from "@/components/game-kit/menu/GameMenuButton";
import { BUG_SAFARI_MENU } from "../menuLook";
import { helperTitle, nextHelperTitle } from "@/lib/bug-safari/helps";
import { mastered, SNEAKY } from "@/lib/bug-safari/hiding";
import { MYSTERY_AT, suspects } from "@/lib/bug-safari/mystery";
import {
  ALL_BUGS,
  bugsIn,
  PLACE_IDS,
  PLACES,
  type PlaceId,
} from "@/lib/bug-safari/bugs";
import {
  helpsDone,
  isOpen,
  kindsMet,
  nextRank,
  rankFor,
  untriedTricks,
  type Progress,
} from "@/lib/bug-safari/progress";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import Icon, { type IconId } from "./icons";
import { hiders } from "./HideGame";

interface SafariMapProps {
  progress: Progress;
  onPlace: (id: PlaceId) => void;
  onGarden: () => void;
  onRaise: () => void;
  onRescue: () => void;
  onTricks: () => void;
  onDress: () => void;
  onRace: () => void;
  onMystery: () => void;
  onHide: () => void;
  onBook: () => void;
  onSettings: () => void;
  onSay: (text: string) => void;
}

const bugs = (n: number) => (n === 1 ? "1 more bug" : `${n} more bugs`);

/**
 * Where shall we go? A trail map with a photo taped on for every place, and
 * the backpack under it. All on one screen, no scrolling on an iPad.
 */
export default function SafariMap({
  progress,
  onPlace,
  onGarden,
  onRaise,
  onRescue,
  onTricks,
  onDress,
  onRace,
  onMystery,
  onHide,
  onBook,
  onSettings,
  onSay,
}: SafariMapProps) {
  const kinds = kindsMet(progress);
  const rank = rankFor(kinds);
  const next = nextRank(kinds);
  const helps = helpsDone(progress);
  const kindness = helperTitle(helps);
  const kinder = nextHelperTitle(helps);
  const masters = mastered(progress);
  const canHide = hiders(progress).length > 0;
  const hasMystery = suspects(progress).length >= MYSTERY_AT;
  return (
    <div
      className={`bs-canvas absolute inset-0 flex flex-col gap-3 overflow-y-auto text-[#26331f] sm:gap-4 dark:text-[#26331f] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <header className="flex items-center gap-3">
        <button
          type="button"
          onClick={() =>
            onSay(
              next
                ? `You are a ${rank.name}! Find ${bugs(next.at - kinds)} to become a ${next.name}.`
                : masters < SNEAKY.length
                  ? `You are ${rank.name}! You are a Master Seeker of ${masters} of the ${SNEAKY.length} bugs that hide.`
                  : `You are ${rank.name}, and Master Seeker of every bug that hides!`
            )
          }
          className="flex min-h-16 min-w-0 flex-1 cursor-pointer items-center gap-3 text-left text-[#f8efd6] focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none"
        >
          <span className="flex size-15 shrink-0 items-center justify-center rounded-[46%_54%_50%_50%/40%_40%_60%_60%] border-[3px] border-[#f8efd6] bg-[#cf4257] text-[#f2b632] outline-2 -outline-offset-8 outline-[#f8efd6]/60 outline-dashed">
            <Icon id="star" className="size-8" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="bs-display line-clamp-2 text-2xl leading-none sm:text-4xl">
              {progress.name ? `${progress.name}, ${rank.name}` : rank.name}
            </span>
            <span className="mt-1.5 flex items-center gap-3">
              <progress
                aria-label="Bugs found"
                value={kinds}
                max={ALL_BUGS.length}
                className="bs-bar h-3 min-w-0 flex-1"
              />
              <span className="text-xl leading-none">
                {kinds} of {ALL_BUGS.length}
              </span>
            </span>
          </span>
        </button>
        {helps > 0 && (
          <button
            type="button"
            onClick={() =>
              onSay(
                `You are a ${kindness?.name}! You helped ${helps === 1 ? "one bug" : `${helps} bugs`} in trouble.${kinder ? ` At ${kinder.at} you'll be a ${kinder.name}.` : ""}`
              )
            }
            aria-label={`${helps} bugs helped`}
            className="bs-display flex h-16 min-w-14 shrink-0 cursor-pointer items-center justify-center gap-1 text-3xl text-[#f8efd6] focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none"
          >
            <Icon id="heart" className="size-8 text-[#ef6a7d]" />
            {helps}
          </button>
        )}
        <GameMenuButton look={BUG_SAFARI_MENU} onOpen={onSettings} />
      </header>

      {/* The trail map, unfolded, with a photo taped on for every place. */}
      <div className="bs-map relative flex-[1_0_auto] rounded-[8px_14px_10px_16px] p-3 shadow-[inset_0_0_60px_rgba(120,85,20,0.35),0_6px_18px_rgba(0,0,0,0.4)] sm:p-5 short:p-3">
        <Trail />
        <div className="relative grid h-full auto-rows-[minmax(9rem,1fr)] grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-6 landscape:grid-cols-4 landscape:sm:gap-y-6 short:auto-rows-[minmax(8rem,1fr)]">
          {PLACE_IDS.map((id, i) => {
            const place = PLACES[id];
            const left = place.opensAt - kinds;
            const here = bugsIn(id);
            const found = here.filter((bug) => progress.met[bug.id]).length;
            return (
              <Photo
                key={id}
                picture={placeUrl(id)}
                name={place.name}
                isOpen={isOpen(progress, id)}
                lockText={`Find ${bugs(left)}`}
                found={found}
                total={here.length}
                tilt={i}
                testId={`place-${id}`}
                onOpen={() => onPlace(id)}
                onLocked={() =>
                  onSay(`Find ${bugs(left)} to open the ${place.name}!`)
                }
              />
            );
          })}
        </div>
      </div>

      {/* What's in the backpack. */}
      <div className="grid grid-cols-2 gap-3 pb-1 landscape:grid-cols-5">
        <Ticket
          name="Bug Book"
          icon="book"
          tone="bg-[#e8642c] text-[#fff8e4]"
          testId="open-book"
          onClick={onBook}
        />
        <Ticket
          name="Bug Tricks"
          picture={trickUrl("shake")}
          badge={untriedTricks(progress).length > 0 ? "NEW!" : undefined}
          testId="open-tricks"
          onClick={onTricks}
        />
        <Ticket
          name="Bug Mystery"
          icon="look"
          tone="bg-[#5b4a86] text-[#fff8e4]"
          isLocked={!hasMystery}
          testId="open-mystery"
          className="col-span-2"
          onClick={() =>
            hasMystery
              ? onMystery()
              : onSay(
                  `Find ${MYSTERY_AT} different bugs first. Then you can solve a mystery!`
                )
          }
        />
        <Ticket
          name="Hide a Bug"
          picture={trickUrl("seek")}
          isLocked={!canHide}
          testId="open-hide"
          onClick={() =>
            canHide
              ? onHide()
              : onSay(
                  "Find a bug that hides first, like the praying mantis. Then you can hide it for somebody!"
                )
          }
        />
        <Ticket
          name="My Garden"
          picture={placeUrl("garden")}
          isLocked={kinds === 0}
          testId="place-garden"
          onClick={() =>
            kinds > 0
              ? onGarden()
              : onSay(
                  "Find a bug first. Then it will come and live in your garden!"
                )
          }
        />
        <Ticket
          name="Dress-up"
          picture={placeUrl("dress")}
          isLocked={kinds === 0}
          testId="open-dress"
          onClick={() =>
            kinds > 0
              ? onDress()
              : onSay("Find a bug first. Then you can put a hat on it!")
          }
        />
        <Ticket
          name="Bug Races"
          picture={placeUrl("race")}
          isLocked={kinds === 0}
          testId="open-race"
          onClick={() =>
            kinds > 0
              ? onRace()
              : onSay("Find a bug first. Then you can cheer for it in a race!")
          }
        />
        <Ticket
          name="Baby Bugs"
          picture={placeUrl("raise")}
          testId="open-raise"
          onClick={onRaise}
        />
        <Ticket
          name="Bug Rescue"
          picture={placeUrl("rescue")}
          testId="open-rescue"
          onClick={onRescue}
        />
      </div>
    </div>
  );
}

/** The dashed way from place to place, drawn under the photos. */
function Trail() {
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="absolute inset-0 hidden h-full w-full landscape:block"
    >
      <path
        d="M3 34 C14 10 30 44 48 24 S80 14 92 28 S99 56 84 54 S20 46 8 62 S20 92 36 76 S70 94 97 70"
        fill="none"
        stroke="#c24a18"
        strokeWidth="5"
        strokeDasharray="14 11"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

interface TicketProps {
  name: string;
  picture?: string;
  icon?: IconId;
  tone?: string;
  isLocked?: boolean;
  badge?: string;
  className?: string;
  testId: string;
  onClick: () => void;
}

function Ticket({
  name,
  picture,
  icon,
  tone = "bs-sheet text-[#26331f]",
  isLocked = false,
  badge,
  className = "",
  testId,
  onClick,
}: TicketProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className={`bs-display relative flex h-20 cursor-pointer items-center landscape:h-17 gap-3 overflow-hidden rounded-[12px_18px_10px_16px] border-[3px] border-[#26331f] pr-3 text-left text-[1.3rem] leading-none short:text-lg shadow-[0_5px_0_#14200f] transition-[transform,box-shadow] duration-75 active:translate-y-1 active:shadow-[0_1px_0_#14200f] focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none sm:text-[1.4rem] short:h-16 ${tone} ${className}`}
    >
      {picture ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={picture}
          alt=""
          draggable={false}
          className={`h-full w-[38%] max-w-28 shrink-0 border-r-[3px] border-[#26331f] object-cover ${isLocked ? "opacity-60 grayscale" : ""}`}
        />
      ) : (
        icon && <Icon id={icon} className="ml-4 size-11" />
      )}
      <span className="min-w-0 flex-1">{name}</span>
      {badge && (
        <span className="bs-wiggle absolute top-1 left-1 rounded-full bg-[#cf4257] px-2.5 py-1 text-base text-[#fff8e4]">
          {badge}
        </span>
      )}
      {isLocked && <Icon id="lock" className="size-7" />}
    </button>
  );
}

const TILTS = [
  "-rotate-2",
  "rotate-1",
  "-rotate-1",
  "rotate-2",
  "rotate-1",
  "-rotate-2",
  "rotate-2",
  "-rotate-1",
];

interface PhotoProps {
  picture: string;
  name: string;
  isOpen: boolean;
  lockText: string;
  found: number;
  total: number;
  /** Which way it was stuck on: a number, so it never changes. */
  tilt: number;
  testId: string;
  onOpen: () => void;
  onLocked: () => void;
}

function Photo({
  picture,
  name,
  isOpen: open,
  lockText,
  found,
  total,
  tilt,
  testId,
  onOpen,
  onLocked,
}: PhotoProps) {
  return (
    <button
      type="button"
      onClick={open ? onOpen : onLocked}
      data-testid={testId}
      className={`relative flex cursor-pointer flex-col bg-[#fffdf3] p-2 pb-1 text-left shadow-[0_5px_12px_rgba(50,32,5,0.45)] transition-transform hover:scale-[1.02] active:scale-[0.97] focus-visible:ring-4 focus-visible:ring-sky-500 focus-visible:outline-none sm:p-2.5 sm:pb-1.5 ${TILTS[tilt % TILTS.length]}`}
    >
      {/* safe-area-ok: a strip of tape on the photo. */}
      <span
        aria-hidden="true"
        className="bs-tape absolute -top-2.5 left-1/2 z-10 h-5 w-20 -translate-x-1/2 -rotate-3"
      />
      <span className="relative min-h-0 w-full flex-1 overflow-hidden bg-[#8da36a]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={picture}
          alt=""
          draggable={false}
          className={`absolute inset-0 h-full w-full object-cover ${open ? "" : "brightness-[0.35] sepia"}`}
        />
        {!open && (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 px-1 text-center text-[#f8efd6]">
            <Icon id="lock" className="size-9 short:size-7" />
            <span className="text-xl leading-none sm:text-2xl short:text-xl">
              {lockText}
            </span>
          </span>
        )}
        {open && found === total && (
          <span
            role="img"
            aria-label="Every bug found"
            className="bs-display bs-stamp absolute right-1.5 bottom-1.5 -rotate-12 rounded-full border-[3px] border-double border-[#fff8e4] bg-[#cf4257]/90 px-2 py-0.5 text-base text-[#fff8e4] sm:text-lg"
          >
            ALL {total}!
          </span>
        )}
      </span>
      <span className="flex items-center justify-between gap-2 pt-1">
        <span className="bs-display text-lg leading-tight sm:text-2xl short:text-lg">
          {name}
        </span>
        {open && found < total && (
          <span
            className="shrink-0 text-xl leading-none text-[#c24a18]"
            role="img"
            aria-label={`${found} of ${total} bugs found`}
          >
            {found}/{total}
          </span>
        )}
      </span>
    </button>
  );
}
