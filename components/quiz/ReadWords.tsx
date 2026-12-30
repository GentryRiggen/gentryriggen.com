import { FOLLOWED, shown } from "./look";

interface ReadWordsProps {
  text: string;
  /** The word being read aloud, or -1. */
  word: number;
}

/** Words that are read aloud, with the one being said lit up. */
export default function ReadWords({ text, word }: ReadWordsProps) {
  const words = shown(text).trim().split(/\s+/);
  if (word < 0 || word >= words.length) return words.join(" ");
  const before = words.slice(0, word).join(" ");
  const after = words.slice(word + 1).join(" ");
  return (
    <>
      {before && `${before} `}
      <span
        data-lit
        className={`rounded-md bg-dunno-lit text-dunno-ink underline decoration-dunno-ink decoration-[0.09em] underline-offset-[0.16em] shadow-[0_0_0_0.08em_var(--color-dunno-lit)] ${FOLLOWED}`}
      >
        {words[word]}
      </span>
      {after && ` ${after}`}
    </>
  );
}
