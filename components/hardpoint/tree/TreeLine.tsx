import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import SpokenText from "../commander/SpokenText";
import { useSpokenLine } from "../commander/useSpokenLine";
import { HEADING } from "../menu/look";

interface TreeLineProps {
  who: CommanderId;
  line: string;
}

/** What the leader says over their tree: out loud the first time you open it. */
export default function TreeLine({ who, line }: TreeLineProps) {
  const spoken = useSpokenLine(who, line, { isOnce: true });
  return (
    <blockquote
      data-testid="hp-tree-line"
      aria-label={line}
      className={`${HEADING} text-2xl [text-shadow:0_0_10px_#000] md:text-3xl`}
    >
      &ldquo;
      <SpokenText text={line} shown={spoken.shown} />
      &rdquo;
    </blockquote>
  );
}
