import { placeUrl } from "@/lib/bug-safari/art";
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
  type Progress,
} from "@/lib/bug-safari/progress";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import Icon, { type IconId } from "./icons";
import { Push } from "./kit";

interface SafariMapProps {
  progress: Progress;
  onPlace: (id: PlaceId) => void;
  onGarden: () => void;
  onRaise: () => void;
  onBook: () => void;
  onSettings: () => void;
  onSay: (text: string) => void;
}

const bugs = (n: number) => (n === 1 ? "1 more bug" : `${n} more bugs`);

/** Where shall we go? Every place on one screen, no scrolling on an iPad. */
export default function SafariMap({
  progress,
  onPlace,
  onGarden,
  onRaise,
  onBook,
  onSettings,
  onSay,
}: SafariMapProps) {
  const kinds = kindsMet(progress);
  const rank = rankFor(kinds);
  const next = nextRank(kinds);
  const helps = helpsDone(progress);
  return (
    <div
      className={`absolute inset-0 flex flex-col gap-3 overflow-y-auto bg-[#dcebc3] text-[#2f3d1c] sm:gap-4 dark:bg-[#dcebc3] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <header className="flex items-center gap-3">
        <button
          type="button"
          onClick={() =>
            onSay(
              next
                ? `You are a ${rank.name}! Find ${bugs(next.at - kinds)} to become a ${next.name}.`
                : `You are a ${rank.name}! You found every single bug!`
            )
          }
          className="flex min-h-16 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-3xl bg-[#fffaec] px-4 py-2 text-left shadow-[0_4px_0_#c4d5a4] focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none"
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#ffc83a] text-[#4a3200]">
            <Icon id="star" className="size-8" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 text-lg leading-tight font-semibold sm:text-2xl">
              {progress.name ? `${progress.name}, ${rank.name}` : rank.name}
            </span>
            <span className="mt-1 flex items-center gap-2">
              <progress
                aria-label="Bugs found"
                value={kinds}
                max={ALL_BUGS.length}
                className="bs-bar h-3 min-w-0 flex-1"
              />
              <span className="text-base font-semibold">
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
                helps === 1
                  ? "You helped one bug in trouble. That was kind!"
                  : `You helped ${helps} bugs in trouble. That was kind!`
              )
            }
            aria-label={`${helps} bugs helped`}
            className="flex h-16 min-w-16 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-3xl bg-[#fffaec] px-3 text-2xl font-bold text-[#ef5b74] shadow-[0_4px_0_#c4d5a4]"
          >
            <Icon id="heart" className="size-7" />
            {helps}
          </button>
        )}
        {/* On a sideways phone the wide button at the bottom has no room. */}
        <Push
          label="Bug Book"
          icon="book"
          tone="leaf"
          isIconOnly
          onClick={onBook}
          className="hidden short:flex"
        />
        <Push
          label="Sound and settings"
          icon="gear"
          isIconOnly
          onClick={onSettings}
        />
      </header>

      <div className="grid flex-[1_0_auto] auto-rows-[minmax(8.5rem,1fr)] short:auto-rows-[minmax(8.2rem,1fr)] grid-cols-2 gap-3 sm:gap-4 landscape:grid-cols-4">
        {PLACE_IDS.map((id) => {
          const place = PLACES[id];
          const left = place.opensAt - kinds;
          const here = bugsIn(id);
          const found = here.filter((bug) => progress.met[bug.id]).length;
          return (
            <PlaceCard
              key={id}
              picture={placeUrl(id)}
              name={place.name}
              isOpen={isOpen(progress, id)}
              lockText={`Find ${bugs(left)}`}
              found={found}
              total={here.length}
              testId={`place-${id}`}
              onOpen={() => onPlace(id)}
              onLocked={() =>
                onSay(`Find ${bugs(left)} to open the ${place.name}!`)
              }
            />
          );
        })}
        <PlaceCard
          picture={placeUrl("garden")}
          name="My Garden"
          isOpen={kinds > 0}
          lockText="Find 1 bug"
          testId="place-garden"
          onOpen={onGarden}
          onLocked={() =>
            onSay(
              "Find a bug first. Then it will come and live in your garden!"
            )
          }
        />
        <PlaceCard
          picture={placeUrl("raise")}
          name="Raise a Butterfly"
          isOpen
          lockText=""
          testId="open-raise"
          onOpen={onRaise}
          onLocked={onRaise}
        />
      </div>

      <div className="grid pb-1 short:hidden">
        <WideButton
          icon="book"
          label="Bug Book"
          tone="bg-[#5fae3a] shadow-[0_5px_0_#3f8223]"
          onClick={onBook}
          testId="open-book"
        />
      </div>
    </div>
  );
}

function WideButton({
  icon,
  label,
  tone,
  onClick,
  testId,
}: {
  icon: IconId;
  label: string;
  tone: string;
  onClick: () => void;
  testId: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className={`flex min-h-[4.5rem] cursor-pointer items-center justify-center gap-2 rounded-3xl px-3 text-lg leading-tight font-semibold text-white transition-transform active:translate-y-1 active:shadow-none sm:gap-3 sm:text-2xl ${tone} focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none`}
    >
      <Icon id={icon} className="size-8 sm:size-10" />
      {label}
    </button>
  );
}

interface PlaceCardProps {
  picture: string;
  name: string;
  isOpen: boolean;
  lockText: string;
  found?: number;
  total?: number;
  testId: string;
  onOpen: () => void;
  onLocked: () => void;
}

function PlaceCard({
  picture,
  name,
  isOpen: open,
  lockText,
  found,
  total,
  testId,
  onOpen,
  onLocked,
}: PlaceCardProps) {
  return (
    <button
      type="button"
      onClick={open ? onOpen : onLocked}
      data-testid={testId}
      className="relative cursor-pointer overflow-hidden rounded-[2rem] border-4 border-[#fffaec] bg-[#9cc46f] text-left shadow-[0_5px_0_#b4c992] transition-transform active:scale-[0.98] focus-visible:ring-4 focus-visible:ring-sky-400 focus-visible:outline-none"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={picture}
        alt=""
        draggable={false}
        className={`absolute inset-0 h-full w-full object-cover ${open ? "" : "opacity-60 brightness-50 saturate-50"}`}
      />
      {!open && (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 pb-10 text-white">
          <Icon id="lock" className="size-9 sm:size-12" />
          <span className="text-base font-semibold sm:text-xl">{lockText}</span>
        </span>
      )}
      {/* safe-area-ok: pinned to its card, not to the screen. */}
      <span className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-x-2 bg-[#fffaec] px-3 py-1.5 sm:px-4 sm:py-2">
        <span className="text-base leading-tight font-semibold text-[#2f3d1c] sm:text-xl landscape:text-lg">
          {name}
        </span>
        {open && total !== undefined && (
          <span
            className="flex gap-1"
            role="img"
            aria-label={`${found} of ${total} bugs found`}
          >
            {Array.from({ length: total }, (_, i) => (
              <span
                key={i}
                className={`size-2.5 rounded-full sm:size-3.5 landscape:size-2.5 ${i < (found ?? 0) ? "bg-[#5fae3a]" : "bg-[#e2d8b8]"}`}
              />
            ))}
          </span>
        )}
      </span>
    </button>
  );
}
