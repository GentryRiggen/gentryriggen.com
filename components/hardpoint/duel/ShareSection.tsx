import { callsignOf } from "@/lib/hardpoint/duel/callsigns";
import { hardpointNow } from "@/lib/hardpoint/seasons/clock";
import type { Duels } from "@/lib/hardpoint/duel/record";
import { MUTED, TEXT_BUTTON } from "../menu/look";
import Switch from "../menu/Switch";
import { tallyLine } from "./words";

interface ShareSectionProps {
  duels: Duels;
  /** Your deck was refused: too many changes today. */
  isRefused: boolean;
  /** At your rank the shared copy has its heaviest cards swapped. */
  isLightened?: boolean;
  onToggle: () => void;
  onRename: () => void;
}

/** What sharing is doing right now, in one plain line. */
function statusLine({ duels, isRefused }: ShareSectionProps): string {
  const { isSharing, isUp, pushed, callsign, strandedUntil } = duels;
  if (!isSharing) {
    if (isUp)
      return "Off. Your shared deck is being deleted. It finishes when you're online.";
    const left = strandedUntil - Math.floor(hardpointNow() / 86_400_000);
    return left > 0
      ? `Off. This device can't delete your old shared deck any more. Other players stop seeing it within ${left} ${left === 1 ? "day" : "days"}.`
      : "Off. Nothing of yours is shared.";
  }
  const name = callsignOf(callsign ?? 0);
  if (isRefused)
    return pushed
      ? "Too many changes for one day. Other players still see your deck as it was."
      : "Your deck couldn't be shared today.";
  return pushed
    ? `Other players can fight your deck. They know it as ${name}.`
    : `Your deck goes up as ${name} when you're online.`;
}

/** The sharing switch, what it means and how your deck has done. */
export default function ShareSection(props: ShareSectionProps) {
  const { duels, isLightened, onToggle, onRename } = props;
  const { defended, isSharing } = duels;
  return (
    <section
      aria-label="Your shared deck"
      className="flex flex-col border-t border-[#262b33]"
    >
      <Switch
        label="Share my deck"
        isOn={isSharing}
        testId="hp-share"
        onToggle={onToggle}
      />
      <p
        data-testid="hp-share-status"
        className={`pt-2 text-sm leading-snug md:text-base ${MUTED}`}
      >
        {statusLine(props)}
        {isSharing && isLightened && (
          <span data-testid="hp-share-lightened">
            {" "}
            At your rank, their copy has its heaviest cards swapped for lighter
            ones.
          </span>
        )}
        {isSharing && defended.held + defended.lost > 0 && (
          <span data-testid="hp-share-defended">
            {" "}
            So far: {tallyLine(defended)}.
          </span>
        )}
      </p>
      {isSharing && (
        <button
          type="button"
          data-testid="hp-share-callsign"
          onClick={onRename}
          className={`${TEXT_BUTTON} -ml-2 min-h-11 self-start px-2 text-sm md:text-base`}
        >
          Pick another callsign
        </button>
      )}
    </section>
  );
}
