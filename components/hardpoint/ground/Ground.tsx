import { type GroundId, groundArt } from "./grounds";

interface GroundProps {
  ground: GroundId;
  /**
   * How much smoked glass lies over it: `clear` for a title or an end
   * scene, `menu` under a screen of text, `board` under a battle.
   */
  veil?: "clear" | "menu" | "board";
  /** Extra classes on the picture (a drain, a slow push). */
  className?: string;
}

const VEIL = {
  clear:
    "bg-[linear-gradient(to_bottom,rgba(6,10,15,.25),transparent_30%,transparent_60%,rgba(6,10,15,.55))]",
  menu: "bg-[linear-gradient(to_bottom,rgba(6,10,15,.5),rgba(6,10,15,.62)_40%,rgba(6,10,15,.8))]",
  board:
    "bg-[linear-gradient(to_bottom,rgba(6,10,15,.42),rgba(6,10,15,.3)_35%,rgba(6,10,15,.5)_60%,rgba(6,10,15,.72))]",
} as const;

/**
 * A faction's ground behind a screen (0.66.0, the Reset): the landscape,
 * full-bleed, under a veil of smoked glass so what sits on it reads.
 * Pictures only: it takes no taps.
 */
export default function Ground({
  ground,
  veil = "menu",
  className = "",
}: GroundProps) {
  return (
    // safe-area-ok: a picture to the edges, nothing touchable
    <div
      aria-hidden="true"
      data-testid="hp-ground"
      data-ground={ground}
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0b1118]"
    >
      <picture>
        <source
          media="(orientation: landscape)"
          srcSet={groundArt(ground, true)}
        />
        <img
          src={groundArt(ground, false)}
          alt=""
          draggable={false}
          decoding="async"
          className={`absolute inset-0 h-full w-full object-cover ${className}`}
        />
      </picture>
      <div className={`absolute inset-0 ${VEIL[veil]}`} />
    </div>
  );
}
