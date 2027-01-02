import { type Front, FRONTS } from "./fronts";

interface BackdropProps {
  front: Front;
  /** The house itself is there by now. */
  isGone: boolean;
}

/** The place that is chosen, large, behind all there is to press. */
export default function Backdrop({ front, isGone }: BackdropProps) {
  return (
    <div
      aria-hidden="true"
      // safe-area-ok: a picture that runs under everything
      className={`pointer-events-none absolute inset-0 overflow-hidden bg-[#0b1638] transition-opacity duration-500 motion-reduce:transition-none ${isGone ? "opacity-0" : ""}`}
    >
      {FRONTS.map((f) => (
        // eslint-disable-next-line @next/next/no-img-element -- a static export: nothing to optimise
        <img
          key={f.id}
          src={f.back}
          alt=""
          draggable={false}
          // The others wait for a quiet moment.
          loading={f.id === front.id ? "eager" : "lazy"}
          className={`absolute inset-0 size-full scale-105 object-cover blur-[3px] transition-opacity duration-500 motion-reduce:transition-none ${f.id === front.id ? "" : "opacity-0"}`}
        />
      ))}
      <div
        // safe-area-ok: darkness behind the words
        className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(9,12,30,.5),rgba(9,12,30,.72))]"
      />
    </div>
  );
}
