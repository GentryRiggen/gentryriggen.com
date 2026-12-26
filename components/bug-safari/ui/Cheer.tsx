import { placeUrl } from "@/lib/bug-safari/art";
import { BUGS, PLACES, type BugId, type PlaceId } from "@/lib/bug-safari/bugs";
import { SEEKER_NAMES } from "@/lib/bug-safari/hiding";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import Icon from "./icons";
import { BugPicture, Confetti, PAPER, Push } from "./kit";

export type CheerNews =
  | { kind: "rank"; name: string }
  | { kind: "place"; place: PlaceId }
  | { kind: "all"; place: PlaceId }
  /** A bug that hides was found often enough to hide even better. */
  | { kind: "seeker"; bug: BugId; level: 3 | 4 }
  | { kind: "solved"; bug: BugId }
  /** Somebody hid it, and somebody else found it. */
  | { kind: "found"; bug: BugId };

export function cheerWords(news: CheerNews): string {
  if (news.kind === "rank") return `Hooray! You are now a ${news.name}!`;
  if (news.kind === "place")
    return `You opened a new place: the ${PLACES[news.place].name}!`;
  if (news.kind === "solved")
    return `Mystery solved! It was the ${BUGS[news.bug].name}!`;
  if (news.kind === "found")
    return `You found the ${BUGS[news.bug].name}! What a good hiding place!`;
  if (news.kind === "seeker")
    return news.level === 3
      ? `${SEEKER_NAMES[3]}! Now the ${BUGS[news.bug].name} will creep away when you're not looking!`
      : `You are a ${SEEKER_NAMES[4]}! The ${BUGS[news.bug].name} has no better place left to hide.`;
  return `You found every bug in the ${PLACES[news.place].name}!`;
}

interface CheerProps {
  news: CheerNews;
  onNext: () => void;
  onGo: (place: PlaceId) => void;
  onMystery: () => void;
  onHide: () => void;
}

export default function Cheer({
  news,
  onNext,
  onGo,
  onMystery,
  onHide,
}: CheerProps) {
  /** Another go at the same thing, beside the way out. */
  const more =
    news.kind === "solved"
      ? { label: "Another mystery!", icon: "look" as const, go: onMystery }
      : news.kind === "found"
        ? { label: "Now you hide one!", icon: "leaf" as const, go: onHide }
        : null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={cheerWords(news)}
      data-testid="cheer"
      className={`absolute inset-0 flex overflow-y-auto bg-[#14200f]/70 ${SAFE_INSETS}`}
    >
      <Confetti />
      <div
        className={`bs-pop relative m-auto flex w-[min(100%,32rem)] flex-col items-center gap-5 rounded-[16px_28px_14px_30px] border-[3px] border-[#26331f] p-7 text-center shadow-2xl ${PAPER}`}
      >
        {news.kind === "place" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={placeUrl(news.place)}
            alt=""
            className="aspect-[4/3] max-h-[38dvh] w-full rounded-xl object-cover"
          />
        ) : "bug" in news ? (
          <BugPicture id={news.bug} className="size-40" />
        ) : (
          <span className="flex size-36 items-center justify-center rounded-full bg-[#f2b632] text-white shadow-[inset_0_0_0_10px_#fbdc8c]">
            <Icon id="star" className="size-24" />
          </span>
        )}
        <h2 className="text-3xl leading-tight bs-display sm:text-4xl">
          {cheerWords(news)}
        </h2>
        <div className="flex flex-wrap justify-center gap-4">
          {news.kind === "place" ? (
            <>
              <Push
                label="Later"
                tone="sand"
                onClick={onNext}
                testId="cheer-next"
              />
              <Push
                label="Let's go there!"
                icon="play"
                tone="sun"
                onClick={() => onGo(news.place)}
                testId="cheer-go"
              />
            </>
          ) : more ? (
            <>
              <Push
                label="That's all"
                tone="sand"
                onClick={onNext}
                testId="cheer-next"
              />
              <Push
                label={more.label}
                icon={more.icon}
                tone="sun"
                onClick={more.go}
                testId="cheer-more"
              />
            </>
          ) : (
            <Push
              label="Yay!"
              icon="heart"
              tone="sun"
              size="lg"
              onClick={onNext}
              testId="cheer-next"
            />
          )}
        </div>
      </div>
    </div>
  );
}
