import type { SetInvite } from "@/lib/quiz/sets";
import { GoIcon } from "./icons";
import Panel from "./ink/Panel";
import { DISPLAY, shown, SLAB } from "./look";
import { useStray } from "./useStray";

/** As many as a phone holds. The rest come up when one of these is done. */
const MOST = { usual: 3, crowded: 2 };

/**
 * The ones with something to ask, the newest first. An older function sends
 * none. `room`: "crowded" beside a note, or where he says more than usual.
 */
export const setsToShow = (
  sets: readonly SetInvite[] = [],
  room: keyof typeof MOST
): SetInvite[] => sets.filter(({ left }) => left > 0).slice(0, MOST[room]);

const FROM = { now: "From your grown-up", next: "Next, from your grown-up" };

export type When = keyof typeof FROM;

export const setsAloud = (when: When) => `${FROM[when]}:`;

/** Then these, for those who can't read them. "" when there are none. */
export const titlesAloud = (sets: readonly SetInvite[]): string =>
  sets.map(({ title }) => `${title}.`).join(" ");

/**
 * What a grown-up has made for them. They may, and need not. "next": there is a
 * round to finish first, so these are only outlined.
 */
export default function SetCards({
  sets,
  when,
  isOff,
  onPick,
}: {
  sets: SetInvite[];
  when: When;
  isOff: boolean;
  onPick: (set: SetInvite) => void;
}) {
  const isStray = useStray();
  return (
    <section aria-label={FROM[when]} className="text-dunno-ink">
      <h2
        className={`${DISPLAY} text-lg leading-tight font-medium sm:text-2xl`}
      >
        {FROM[when]}
      </h2>
      <ul className="mt-2.5 flex flex-col gap-2.5 sm:mt-4 sm:gap-4 dunno-low:sm:mt-3 dunno-low:sm:gap-3">
        {sets.map((set) => (
          <li key={set.id}>
            <button
              type="button"
              disabled={isOff}
              onClick={() => !isStray() && onPick(set)}
              className={`${SLAB} relative isolate flex min-h-13 w-full items-center justify-between gap-2 px-5 py-2 text-left text-xl leading-tight font-semibold disabled:opacity-60 sm:min-h-20 sm:gap-3 sm:px-7 sm:text-[1.6rem] dunno-low:sm:min-h-15`}
            >
              <Panel line={when === "next" ? "dashed" : "soft"} />
              <span className="min-w-0 break-words">{shown(set.title)}</span>
              {when === "now" && (
                <GoIcon className="size-6 shrink-0 sm:size-9" />
              )}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
