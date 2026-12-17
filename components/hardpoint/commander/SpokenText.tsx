interface SpokenTextProps {
  text: string;
  /** How many letters have been said. */
  shown: number;
  /** The rest waits in sight, dim, rather than out of sight. */
  isDim?: boolean;
}

/**
 * A line part way through being said. The words to come already hold their
 * place, so a line never jumps as it fills in.
 */
export default function SpokenText({
  text,
  shown,
  isDim = false,
}: SpokenTextProps) {
  return (
    <>
      {text.slice(0, shown)}
      {shown < text.length && (
        <span className={isDim ? "opacity-45" : "opacity-0"}>
          {text.slice(shown)}
        </span>
      )}
    </>
  );
}
