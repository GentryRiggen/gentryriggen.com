interface HintsProps {
  hasPad: boolean;
}

const KEYS = [
  ["← →", "Choose"],
  ["Enter", "Play"],
  ["/", "Search"],
  ["R", "Surprise me"],
] as const;
const PAD = [
  ["✛", "Choose"],
  ["A", "Play"],
  ["Y", "Surprise me"],
  ["LB RB", "Tabs"],
] as const;

/** What the keys do, on a screen that has keys; a controller's once used. */
export default function Hints({ hasPad }: HintsProps) {
  return (
    <dl
      className={`justify-end gap-6 px-10 pb-5 text-sm text-white/65 ${
        hasPad
          ? "flex"
          : "hidden lg:[@media(hover:hover)_and_(min-height:44rem)]:flex"
      }`}
    >
      {(hasPad ? PAD : KEYS).map(([key, does]) => (
        <div key={key} className="flex items-center gap-2">
          <dt className="min-w-7 rounded-md bg-white/12 px-1.5 py-0.5 text-center font-medium text-white/90">
            {key}
          </dt>
          <dd>{does}</dd>
        </div>
      ))}
    </dl>
  );
}
