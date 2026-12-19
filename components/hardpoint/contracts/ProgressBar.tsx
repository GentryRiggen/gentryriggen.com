interface ProgressBarProps {
  progress: number;
  target: number;
  /** Where it stood before a battle: the part since then is brighter. */
  before?: number;
  /** What a screen reader calls it. */
  label: string;
  className?: string;
}

/** A percentage of `target`, 0 to 100. */
const pct = (n: number, target: number) =>
  target > 0 ? Math.max(0, Math.min(100, (n / target) * 100)) : 0;

/**
 * A contract's progress (0.80.0): a thin static bar in the faction's light,
 * drawn as SVG so its length needs no inline style. With `before`, what a
 * battle added is full strength and what was there already is dimmer.
 */
export default function ProgressBar({
  progress,
  target,
  before,
  label,
  className = "h-1",
}: ProgressBarProps) {
  const done = pct(progress, target);
  const was = before === undefined ? done : pct(before, target);
  return (
    <svg
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={target}
      aria-valuenow={progress}
      viewBox="0 0 100 1"
      preserveAspectRatio="none"
      className={`block w-full ${className}`}
    >
      <rect width={100} height={1} className="fill-white/15" />
      <rect width={done} height={1} className="fill-[var(--hp-neon,#f2c14e)]" />
      {was < done && (
        <rect width={was} height={1} className="fill-[#071018]/45" />
      )}
    </svg>
  );
}
