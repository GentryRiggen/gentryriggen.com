import type { Twist } from "@/lib/wingworks/jobs/jobs";
import Icon, { GROUP_ICON, GROUP_LABEL, type IconName } from "../look/icons";

/** Each twist's picture and the words a screen reader hears. */
export function twistLook(tw: Twist): { icon: IconName; name: string } {
  switch (tw.kind) {
    case "time":
      return { icon: "clock", name: "In time" };
    case "gentle":
      return { icon: "cargo-glass", name: "Gentle landings" };
    case "intact":
      return { icon: "plane-whole", name: "Nothing broken off" };
    case "fuel":
      return { icon: "fuel", name: "Fuel left" };
    case "without":
      return {
        icon: GROUP_ICON[tw.group],
        name: `No ${GROUP_LABEL[tw.group].toLowerCase()} parts`,
      };
  }
}

/** The clock as m:ss. */
export function clockText(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

interface TwistPictureProps {
  twist: Twist;
  className?: string;
}

/**
 * A twist's picture; "without" is its group's tray picture crossed out.
 * Sized by `className` (the box), drawn in `currentColor`.
 */
export default function TwistPicture({
  twist,
  className = "size-6",
}: TwistPictureProps) {
  const look = twistLook(twist);
  return (
    <span className={`relative grid place-items-center ${className}`}>
      <Icon name={look.icon} className="size-full" weight={1.9} />
      {twist.kind === "without" && (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="absolute inset-0 size-full"
        >
          <path
            d="M4.5 19.5 19.5 4.5"
            stroke="white"
            strokeWidth={4.4}
            strokeLinecap="round"
          />
          <path
            d="M4.5 19.5 19.5 4.5"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
          />
        </svg>
      )}
    </span>
  );
}
