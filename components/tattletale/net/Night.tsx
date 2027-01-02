interface NightProps {
  /** Stood back from, for what is in front. */
  isDim: boolean;
  /** The house further down the hill, and more sky to read on. */
  isLow: boolean;
}

/** The night outside, with Gran's house lit up in it. */
export default function Night({ isDim, isLow }: NightProps) {
  return (
    <div
      aria-hidden="true"
      // safe-area-ok: a picture that runs under everything
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0b1638]"
    >
      <div
        className={`relative size-full transition-[opacity,translate] duration-700 ease-out motion-reduce:transition-none ${isDim ? "opacity-30" : ""} ${isLow ? "translate-y-[15%] short:translate-y-[38%]" : ""}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a static export: nothing to optimise */}
        <img
          src="/tattletale-together/v1/night.webp"
          alt=""
          draggable={false}
          className="size-full object-cover object-bottom"
        />
        <div
          // safe-area-ok: darkness behind the words, not a thing to read
          className="absolute inset-x-0 top-0 h-1/2 bg-[linear-gradient(to_bottom,#0b1638,rgba(11,22,56,.45)_45%,transparent)]"
        />
      </div>
    </div>
  );
}
