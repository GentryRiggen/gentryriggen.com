import type { Ask, Choice, Picture } from "../types";

/**
 * An ask answered by tapping one of `labels`, the right one marked with a
 * star. `quiet` when reading the choices is what is being practised.
 */
export function tapAsk(
  say: string,
  labels: readonly string[],
  more: Partial<Pick<Ask, "passage" | "picture" | "hearFirst">> & {
    quiet?: boolean;
  } = {}
): Ask {
  const { quiet, ...rest } = more;
  return tapped(
    say,
    labels.map((label) => ({ label })),
    quiet ? { ...rest, quietChoices: true } : rest
  );
}

/** The same, with a picture for each choice. Their labels are never read out. */
export function tapPicture(
  say: string,
  pictures: readonly (readonly [label: string, picture: Picture])[]
): Ask {
  return tapped(
    say,
    pictures.map(([label, picture]) => ({ label, picture })),
    { quietChoices: true }
  );
}

function tapped(say: string, marked: Choice[], more: Partial<Ask>): Ask {
  const right = marked.filter(({ label }) => label.startsWith("*"));
  if (right.length !== 1) throw new Error(`One star, please: "${say}"`);
  return {
    say,
    ...more,
    choices: marked.map((c) => ({ ...c, label: c.label.replace(/^\*/, "") })),
    expected: { kind: "tap", answer: right[0].label.slice(1) },
  };
}
