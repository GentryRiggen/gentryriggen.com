import { QuietButton } from "../ink/Buttons";
import { useStray } from "../useStray";
import { LedgeIcon } from "./ledges/icons";

/** To the games, from a child's home. Always there, whatever the round is at. */
export default function PlayButton({ onPlay }: { onPlay: () => void }) {
  const isStray = useStray();
  return (
    <QuietButton
      onClick={() => {
        if (!isStray()) onPlay();
      }}
      className="shrink-0 px-3! sm:px-6! sm:text-3xl!"
    >
      <LedgeIcon className="size-8 sm:size-11" />
      Play
    </QuietButton>
  );
}
