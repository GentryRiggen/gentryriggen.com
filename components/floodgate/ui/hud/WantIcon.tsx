import type { WantId } from "@/lib/floodgate/types";
import { GoalIcon, LineIcon } from "./kit";
import { drawnAs } from "./yearWords";

interface WantIconProps {
  /** Null: a home, which only wants to stay dry. */
  id: WantId | null;
  className?: string;
}

/** What somebody in the flood years wants, the same wherever it is shown. */
export default function WantIcon({ id, className }: WantIconProps) {
  if (!id) return <LineIcon is="house" className={className} />;
  if (id === "pond") return <LineIcon is="pond" className={className} />;
  const drawn = drawnAs(id);
  return drawn ? (
    <GoalIcon drawn={drawn} className={className} />
  ) : (
    <LineIcon is="bridge" className={className} />
  );
}
