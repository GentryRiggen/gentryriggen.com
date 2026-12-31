import { DropIcon } from "./kit";

/** A dare is scored like golf: a tick for each swipe, a drop where par is. */
export default function Swipes({
  swipes,
  par,
}: {
  swipes: number;
  par: number;
}) {
  const n = Math.min(18, Math.max(par + 2, swipes));
  return (
    <span
      role="img"
      aria-label={`${swipes} swipes. ${par} or fewer earns three drops`}
      data-testid="swipes"
      data-swipes={swipes}
      className="flex h-6 items-center gap-2"
    >
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="flex items-center gap-2">
          <span
            className={`h-[18px] w-1 rounded-full shadow-[0_0_4px_rgba(8,10,12,.7)] ${i < swipes ? "bg-[#f4eee0]" : "bg-[#f4eee0]/35"}`}
          />
          {i + 1 === par && (
            <DropIcon isFull={swipes <= par} className="size-5" />
          )}
        </span>
      ))}
      {swipes > n && <span className="text-base font-semibold">{swipes}</span>}
    </span>
  );
}
