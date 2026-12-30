import type { ReactNode } from "react";
import type { Wish } from "@/lib/quiz/boat/changed";
import type { Day, KidRoom, Sheet } from "@/lib/quiz/boat/view";
import type { Doodle } from "@/lib/quiz/doodles";
import Dunno, { type Pose } from "../Dunno";
import { GoIcon } from "../icons";
import { GoButton } from "../ink/Buttons";
import Drawing, { FELT } from "../ink/Drawing";
import Drawn from "../ink/Drawn";
import Says from "../ink/Says";
import { LoosePeg } from "../ink/Scenery";
import { LedgeIcon } from "../games/ledges/icons";
import { DISPLAY, HAND, READING } from "../look";
import BoatCard from "./BoatCard";
import type { LedgeNews } from "./ledges";
import { ToldBubble } from "./parts";
import Path, { pathAloud } from "./Path";
import type { RoomInfo } from "./rooms";
import { dayWords, roomSays, sentence, wishFor, WISHES } from "./words";

interface RoomCardProps {
  info: RoomInfo;
  room: KidRoom;
  today: Day;
  /** From the ledges. It makes room for something to press. */
  news: LedgeNews | null;
  /** What he said to what they asked of it, in place of the rest. */
  reply: string | null;
  isBusy: boolean;
  onWish: (wish: Wish) => void;
  onHear: () => void;
  onClose: () => void;
}

const textOf = ({ page, about }: Pick<Sheet, "page" | "about">) =>
  sentence(page ?? about);

/** The whole card, for those who can't read it. */
export function roomAloud(
  info: RoomInfo,
  room: KidRoom,
  today: Day,
  news: LedgeNews | null
): string {
  const { then, now, path } = room;
  const only = then ?? now;
  return [
    `${info.name}.`,
    ...(path ? pathAloud(path) : []),
    ...(only ? [textOf(only)] : []),
    ...roomSays(room, today),
    ...(then && now?.page ? [sentence(now.page)] : []),
    ...(news && (path || !wishFor(room)) ? [news.aloud] : []),
  ].join(" ");
}

function poseOf({ ink, then, now, isResting }: KidRoom): Pose {
  if (isResting) return "doze";
  if (then && !now) return "think";
  return ink === "full" || now ? "cheer" : "idle";
}

/** What is behind a door: the one that stumped them, and the same one now. */
export default function RoomCard({
  info,
  room,
  today,
  news,
  reply,
  isBusy,
  onWish,
  onHear,
  onClose,
}: RoomCardProps) {
  const wish = wishFor(room);
  const { then, now, isTold, ink, path } = room;
  // Older ones have only the sheets to show.
  const hasPath = path !== undefined;
  const title = (sheet: Sheet) =>
    sheet.day ? dayWords(sheet.day, today).title : undefined;
  return (
    <BoatCard
      title={info.name}
      about={info.about}
      drawing={
        <Drawing
          of={info.drawing}
          as={ink === "full" ? "known" : ink === "none" ? "drying" : "plain"}
          isInAir
          fill={FELT[info.felt]}
          className="w-14 shrink-0 sm:w-17"
        />
      }
      isBig={hasPath}
      onHear={onHear}
      onClose={onClose}
    >
      <div
        className={
          hasPath
            ? "mt-5 grid gap-x-10 gap-y-7 sm:mt-6 dunno-wide:grid-cols-[1.08fr_1fr] dunno-low:mt-4"
            : ""
        }
      >
        {path && <Path path={path} today={today} />}
        <div
          className={
            hasPath
              ? "flex flex-col gap-6 dunno-low:gap-4"
              : "mt-6 sm:mt-8 dunno-low:sm:mt-6"
          }
        >
          <div className="relative flex items-start justify-center gap-1.5 sm:gap-5">
            <Line />
            {then && (
              <Pinned
                when="Then"
                day={title(then)}
                doodle={then.doodle}
                look="wet"
                isSmall={hasPath}
                foot="It stumped you."
              >
                {textOf({ about: then.about })}
              </Pinned>
            )}
            {then && (
              <GoIcon className="mt-20 size-8 shrink-0 sm:mt-24 sm:size-11" />
            )}
            {now && (
              <Pinned
                when={then ? "Now" : "You got it"}
                day={title(now)}
                doodle={now.doodle}
                look="dry"
                isSmall={hasPath}
                isTold={isTold}
              >
                {textOf(now)}
              </Pinned>
            )}
            {!now && (
              <Pinned
                when={then ? "Soon" : undefined}
                doodle="ask"
                look={then ? "next" : "wet"}
                isSmall={hasPath}
                isTold={isTold}
              >
                {then ? "Next time?" : "What will it be?"}
              </Pinned>
            )}
          </div>
          <div
            className={
              hasPath
                ? "mt-auto flex flex-col gap-4"
                : `mt-6 flex items-center gap-5 sm:gap-6 dunno-low:sm:mt-4 ${
                    wish
                      ? "flex-col dunno-low:sm:flex-row dunno-low:sm:items-end"
                      : "flex-col-reverse sm:flex-row sm:items-end sm:justify-center"
                  }`
            }
          >
            <div className="flex items-end gap-7 sm:gap-10">
              <Dunno
                pose={poseOf(room)}
                className={`w-18 shrink-0 ${hasPath ? "sm:w-20" : "sm:w-28"}`}
              />
              <Says
                dunnoIs="left"
                className={`max-w-md px-5 py-3.5 sm:px-7 sm:py-5 ${news || wish ? "" : "dunno-wide:max-w-xl"}`}
              >
                <p
                  className={`${DISPLAY} text-lg leading-snug font-bold ${hasPath ? "sm:text-xl" : "sm:text-[1.45rem]"}`}
                >
                  {reply ?? roomSays(room, today).join(" ")}
                </p>
              </Says>
            </div>
            {news && hasPath && <LedgeNote>{news.words}</LedgeNote>}
            {wish ? (
              <GoButton
                disabled={isBusy}
                onClick={() => onWish(wish)}
                className={
                  hasPath
                    ? "w-full sm:min-h-16! sm:text-2xl!"
                    : "w-full sm:w-auto sm:min-h-18! sm:text-3xl! dunno-low:sm:max-w-64 dunno-low:sm:shrink-0"
                }
              >
                {isBusy ? "One moment…" : WISHES[wish].button}
              </GoButton>
            ) : (
              news && !hasPath && <LedgeNote>{news.words}</LedgeNote>
            )}
          </div>
        </div>
      </div>
    </BoatCard>
  );
}

function LedgeNote({ children }: { children: string }) {
  return (
    <p
      className={`${READING} relative isolate flex items-center gap-3 px-5 py-2.5 text-lg leading-snug text-dunno-ink sm:max-w-60 sm:shrink-0 sm:text-xl`}
    >
      <Drawn fill="fill-dunno-page" pen={3.5} corner={18} />
      <LedgeIcon className="size-9 shrink-0" />
      <span>
        <span className="block text-[0.8em] text-dunno-soft">
          Up on the ledges
        </span>
        <span className="font-bold">{children}</span>
      </span>
    </p>
  );
}

/** What the sheets hang from. */
function Line() {
  return (
    <svg
      viewBox="0 0 100 10"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-4 w-full overflow-visible"
    >
      <path
        d="M0 0 Q50 14 100 0"
        vectorEffect="non-scaling-stroke"
        strokeWidth="4"
        strokeLinecap="round"
        className="fill-none stroke-dunno-line"
      />
    </svg>
  );
}

const SHEETS = {
  /** Only ever asked, so it is still wet. */
  wet: {
    fill: "fill-dunno-paper",
    line: "dashed",
    tilt: "-rotate-2",
    text: "text-dunno-line",
  },
  dry: {
    fill: "fill-dunno-page",
    line: "whole",
    tilt: "rotate-1",
    text: "text-dunno-ink",
  },
  next: {
    fill: "fill-dunno-sun",
    line: "whole",
    tilt: "rotate-1",
    text: "text-dunno-ink",
  },
} as const;

interface PinnedProps {
  when?: string;
  day?: string;
  doodle: Doodle | "ask";
  look: keyof typeof SHEETS;
  foot?: string;
  isTold?: boolean;
  /** Beside the way through the room. */
  isSmall?: boolean;
  children: ReactNode;
}

function Pinned({
  when,
  day,
  doodle,
  look,
  foot,
  isTold,
  isSmall = false,
  children,
}: PinnedProps) {
  const { fill, line, tilt, text } = SHEETS[look];
  return (
    <figure className="flex w-full max-w-60 min-w-0 flex-1 flex-col items-center pt-3">
      <div
        className={`relative isolate flex w-full flex-col items-center justify-center gap-2 px-3 pt-6 pb-4 text-center ${isSmall ? "min-h-36" : "min-h-44 sm:min-h-52 sm:px-5"} ${text} ${tilt}`}
      >
        <LoosePeg fill="fill-dunno-body" className="-top-4" />
        <Drawn fill={fill} line={line} corner={10} />
        <Drawing
          of={doodle}
          as={look === "wet" ? "drying" : look === "dry" ? "known" : "plain"}
          pen={6}
          className={`w-14 shrink-0 ${isSmall ? "" : "sm:w-20"}`}
        />
        <span
          className={`${HAND} max-w-full text-[1.3rem] leading-[1.1] break-words ${isSmall ? "" : "sm:text-[1.6rem]"}`}
        >
          {children}
        </span>
        {foot && (
          <span
            className={`${READING} text-[0.95rem] leading-tight sm:text-lg`}
          >
            {foot}
          </span>
        )}
        {isTold && (
          <svg
            viewBox="0 0 40 42"
            aria-hidden="true"
            className="absolute -top-3 -right-2 w-12 overflow-visible sm:-right-4 sm:w-15"
          >
            <ToldBubble size={38} />
          </svg>
        )}
      </div>
      {(when || day) && (
        <figcaption
          className={`${DISPLAY} mt-2 text-center text-lg leading-tight font-extrabold sm:text-[1.35rem]`}
        >
          {when}
          {day && (
            <span
              className={`${READING} block text-base font-normal sm:text-lg`}
            >
              {day}
            </span>
          )}
        </figcaption>
      )}
    </figure>
  );
}
