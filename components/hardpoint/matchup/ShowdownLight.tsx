import type { PilotWay } from "./pilots";

interface ShowdownLightProps {
  way: PilotWay;
  /**
   * `back` sits between the Walkers and the pilots (the night over the far
   * ground, the storm's sky); `front` over the pilots (the black, the
   * searchlight's dark, the smoke, the strike's glare).
   */
  layer: "back" | "front";
}

/** The night the floodlights come up out of. */
const NIGHT = "bg-[#03060b]";

/**
 * The showdown's light and air (0.80.4), whole-screen layers driven by the
 * `hp-duo` block in globals.css through the scene's `data-way`. Each one
 * ends at nothing, so every way lands on the same lit frame; with reduced
 * motion they are not drawn at all. Plain gradients, moved only by
 * transform and opacity, so an old iPad keeps up.
 */
export default function ShowdownLight({ way, layer }: ShowdownLightProps) {
  if (layer === "back") {
    if (way !== "dark" && way !== "storm" && way !== "smoke") return null;
    return (
      <>
        <div
          aria-hidden="true"
          className={`hp-show hp-show-dim pointer-events-none absolute inset-0 ${NIGHT}`}
        />
        {way === "storm" && (
          <div
            aria-hidden="true"
            className="hp-show hp-show-flash pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,#f4f7ff,rgba(214,226,255,.92)_38%,rgba(160,178,214,.5)_62%,rgba(90,104,130,.15))]"
          />
        )}
      </>
    );
  }
  switch (way) {
    case "cut":
      return (
        <div
          aria-hidden="true"
          className="hp-show hp-show-black pointer-events-none absolute inset-0 bg-black"
        />
      );
    case "sweep":
      // Three screens wide, dark but for a slanted shaft of light in the
      // middle; moving it is the searchlight crossing the scene.
      return (
        <div
          aria-hidden="true"
          className="hp-show hp-show-night pointer-events-none absolute inset-y-0 left-0 w-[300vw] bg-[linear-gradient(100deg,transparent_45%,rgba(222,232,255,.2)_50%,transparent_55%),linear-gradient(100deg,rgba(3,6,11,.9)_42%,rgba(3,6,11,.45)_45.5%,transparent_47.5%,transparent_52.5%,rgba(3,6,11,.45)_54.5%,rgba(3,6,11,.9)_58%)]"
        />
      );
    case "smoke":
      // A bank of smoke a side, billowing along its top, and a thinner one
      // further back; the nearer rolls back faster. Their inner edges fade
      // (a still mask), so the two halves meet as one wall.
      return (
        <>
          <div
            aria-hidden="true"
            className="hp-show hp-show-smoke-l2 pointer-events-none absolute inset-y-0 left-[-15%] w-[80%] bg-[radial-gradient(ellipse_30%_9%_at_30%_24%,rgba(150,158,168,0.56),transparent_72%),radial-gradient(ellipse_34%_10%_at_70%_30%,rgba(140,148,158,0.6),transparent_72%),radial-gradient(ellipse_40%_14%_at_50%_42%,rgba(164,172,182,0.48),transparent_72%),radial-gradient(ellipse_36%_12%_at_76%_58%,rgba(84,92,102,0.44),transparent_72%),radial-gradient(ellipse_40%_12%_at_28%_72%,rgba(172,180,190,0.36),transparent_72%),radial-gradient(ellipse_44%_10%_at_60%_86%,rgba(92,100,110,0.4),transparent_72%),linear-gradient(to_bottom,transparent_14%,rgba(132,140,150,.7)_30%,rgba(120,128,138,.8))] [mask-image:linear-gradient(to_right,#000_55%,transparent_98%)] [-webkit-mask-image:linear-gradient(to_right,#000_55%,transparent_98%)]"
          />
          <div
            aria-hidden="true"
            className="hp-show hp-show-smoke-r2 pointer-events-none absolute inset-y-0 right-[-15%] w-[80%] bg-[radial-gradient(ellipse_30%_9%_at_70%_24%,rgba(150,158,168,0.56),transparent_72%),radial-gradient(ellipse_34%_10%_at_30%_30%,rgba(140,148,158,0.6),transparent_72%),radial-gradient(ellipse_40%_14%_at_50%_42%,rgba(164,172,182,0.48),transparent_72%),radial-gradient(ellipse_36%_12%_at_24%_58%,rgba(84,92,102,0.44),transparent_72%),radial-gradient(ellipse_40%_12%_at_72%_72%,rgba(172,180,190,0.36),transparent_72%),radial-gradient(ellipse_44%_10%_at_40%_86%,rgba(92,100,110,0.4),transparent_72%),linear-gradient(to_bottom,transparent_14%,rgba(132,140,150,.7)_30%,rgba(120,128,138,.8))] [mask-image:linear-gradient(to_left,#000_55%,transparent_98%)] [-webkit-mask-image:linear-gradient(to_left,#000_55%,transparent_98%)]"
          />
          <div
            aria-hidden="true"
            className="hp-show hp-show-smoke-l pointer-events-none absolute inset-y-0 left-[-20%] w-[85%] bg-[radial-gradient(ellipse_30%_9%_at_70%_24%,rgba(150,158,168,0.7),transparent_72%),radial-gradient(ellipse_34%_10%_at_30%_30%,rgba(140,148,158,0.75),transparent_72%),radial-gradient(ellipse_40%_14%_at_50%_42%,rgba(164,172,182,0.6),transparent_72%),radial-gradient(ellipse_36%_12%_at_24%_58%,rgba(84,92,102,0.55),transparent_72%),radial-gradient(ellipse_40%_12%_at_72%_72%,rgba(172,180,190,0.45),transparent_72%),radial-gradient(ellipse_44%_10%_at_40%_86%,rgba(92,100,110,0.5),transparent_72%),linear-gradient(to_bottom,transparent_20%,rgba(120,128,138,.9)_36%,rgba(110,118,128,.96))] [mask-image:linear-gradient(to_right,#000_55%,transparent_98%)] [-webkit-mask-image:linear-gradient(to_right,#000_55%,transparent_98%)]"
          />
          <div
            aria-hidden="true"
            className="hp-show hp-show-smoke-r pointer-events-none absolute inset-y-0 right-[-20%] w-[85%] bg-[radial-gradient(ellipse_30%_9%_at_30%_24%,rgba(150,158,168,0.7),transparent_72%),radial-gradient(ellipse_34%_10%_at_70%_30%,rgba(140,148,158,0.75),transparent_72%),radial-gradient(ellipse_40%_14%_at_50%_42%,rgba(164,172,182,0.6),transparent_72%),radial-gradient(ellipse_36%_12%_at_76%_58%,rgba(84,92,102,0.55),transparent_72%),radial-gradient(ellipse_40%_12%_at_28%_72%,rgba(172,180,190,0.45),transparent_72%),radial-gradient(ellipse_44%_10%_at_60%_86%,rgba(92,100,110,0.5),transparent_72%),linear-gradient(to_bottom,transparent_20%,rgba(120,128,138,.9)_36%,rgba(110,118,128,.96))] [mask-image:linear-gradient(to_left,#000_55%,transparent_98%)] [-webkit-mask-image:linear-gradient(to_left,#000_55%,transparent_98%)]"
          />
        </>
      );
    case "storm":
      return (
        <div
          aria-hidden="true"
          className="hp-show hp-show-glare pointer-events-none absolute inset-0 bg-[#eef3ff]"
        />
      );
    default:
      return null;
  }
}
