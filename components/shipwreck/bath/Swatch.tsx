import type { Filament } from "@/lib/shipwreck/bath/filaments";

/** Each filament's reel, in its colours (Tailwind needs whole names). */
const REEL: Record<string, string> = {
  own: "bg-[conic-gradient(#111827_0_33%,#f8fafc_33%_66%,#d97706_66%)]",
  red: "bg-[#e4252c]",
  orange: "bg-[#ff7a14]",
  yellow: "bg-[#ffcf1c]",
  green: "bg-[#35b34a]",
  blue: "bg-[#1f6fe5]",
  purple: "bg-[#8a45d6]",
  pink: "bg-[#ff5fa8]",
  white: "bg-[#f1f0ea]",
  rainbow:
    "bg-[linear-gradient(#a855f7,#3b82f6,#22c55e,#facc15,#f97316,#ef4444)]",
  silver:
    "bg-[linear-gradient(135deg,#7d8792,#ffffff_45%,#c4ccd4_60%,#7d8792)]",
  steel: "bg-[linear-gradient(135deg,#2f3741,#a9b4c0_45%,#66717e_60%,#2f3741)]",
  gold: "bg-[linear-gradient(135deg,#a8700f,#ffe08a_45%,#d99a1f_60%,#a8700f)]",
  glow: "bg-[radial-gradient(#e9ffd9,#86efac_60%,#166534)]",
};

interface SwatchProps {
  filament: Filament;
  isChosen: boolean;
  onChoose: () => void;
}

/** A reel of filament to print her in. */
export default function Swatch({ filament, isChosen, onChoose }: SwatchProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isChosen}
      aria-label={filament.name}
      data-testid={`shipwreck-bath-filament-${filament.id}`}
      onClick={onChoose}
      className={`pointer-events-auto grid size-12 shrink-0 touch-manipulation place-items-center rounded-full border-4 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-500 active:scale-95 ${REEL[filament.id]} ${
        isChosen
          ? "border-slate-950 dark:border-white"
          : "border-white dark:border-slate-600"
      }`}
    >
      {/* The hole in the reel's middle. */}
      <span
        aria-hidden="true"
        className="size-3 rounded-full border border-slate-900/30 bg-white/90 dark:bg-slate-900/90"
      />
    </button>
  );
}
