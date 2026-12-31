const LINES = {
  /** Its color alone. */
  none: "",
  /** A card on the page. */
  soft: "border border-dunno-shade shadow-[0_1px_2px_rgb(0_0_0/0.04),0_6px_20px_rgb(0_0_0/0.05)]",
  /** The one that is picked, or that is being pressed. */
  strong: "border-[3px] border-dunno-ink",
  /** Not there yet, or coming back another day. */
  dashed: "border-2 border-dashed border-dunno-soft/45",
};
const ROUND = {
  s: "rounded-xl",
  m: "rounded-2xl",
  l: "rounded-[1.75rem]",
  full: "rounded-full",
};

interface PanelProps {
  /** A `bg-…` class. */
  fill?: string;
  line?: keyof typeof LINES;
  round?: keyof typeof ROUND;
  className?: string;
}

/**
 * The surface behind something. Put it first in anything that is `relative
 * isolate`: it fills that, and never takes a touch.
 */
export default function Panel({
  fill = "bg-dunno-page",
  line = "soft",
  round = "l",
  className = "",
}: PanelProps) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 -z-10 ${fill} ${LINES[line]} ${ROUND[round]} ${className}`}
    />
  );
}
