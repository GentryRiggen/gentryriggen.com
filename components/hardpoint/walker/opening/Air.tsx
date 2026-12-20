import type { Air as AirKind } from "./shots";

interface AirProps {
  air: readonly AirKind[];
  /** Your lamp is out (her eye is on). */
  isLampOut: boolean;
  /** How the lamp's pool fades in and out. */
  fade: string;
}

/** Where the glints of salt catch your lamp. */
const GLINTS = [
  "left-[18%] top-[72%] [--glint-d:-0.4s]",
  "left-[34%] top-[81%] [--glint-d:-1.6s]",
  "left-[52%] top-[76%] [--glint-d:-2.3s]",
  "left-[67%] top-[86%] [--glint-d:-0.9s]",
  "left-[79%] top-[70%] [--glint-d:-3.1s]",
  "left-[42%] top-[90%] [--glint-d:-2.8s]",
  "left-[24%] top-[88%] [--glint-d:-1.1s]",
] as const;
const MOTES = [
  "left-[14%] top-[64%] [--mote-d:-3s] [--mote-s:16s]",
  "left-[31%] top-[80%] [--mote-d:-9s] [--mote-s:19s]",
  "left-[49%] top-[70%] [--mote-d:-5s] [--mote-s:15s]",
  "left-[66%] top-[86%] [--mote-d:-12s] [--mote-s:21s]",
  "left-[82%] top-[74%] [--mote-d:-1s] [--mote-s:17s]",
] as const;
/** Sparks off a burning town, rising fast. */
const EMBERS = [
  "left-[8%] top-[78%] [--mote-d:-1s] [--mote-s:5s]",
  "left-[21%] top-[90%] [--mote-d:-3.2s] [--mote-s:6s]",
  "left-[37%] top-[84%] [--mote-d:-0.4s] [--mote-s:4.5s]",
  "left-[55%] top-[92%] [--mote-d:-2.5s] [--mote-s:5.5s]",
  "left-[63%] top-[80%] [--mote-d:-4.1s] [--mote-s:6.5s]",
  "left-[76%] top-[88%] [--mote-d:-1.7s] [--mote-s:5s]",
  "left-[90%] top-[82%] [--mote-d:-3.6s] [--mote-s:4.8s]",
] as const;

/** What is in the air over a shot: weather, smoke, sparks, your lamp. */
export default function Air({ air, isLampOut, fade }: AirProps) {
  return (
    <>
      {air.includes("smoke") && (
        <>
          <div className="hp-op-smoke absolute top-[10%] left-[-30%] h-[70%] w-[90%] rounded-full bg-[radial-gradient(closest-side,rgba(40,38,36,.55),transparent)] blur-2xl" />
          <div className="hp-op-smoke absolute top-[35%] right-[-35%] h-[60%] w-[80%] rounded-full bg-[radial-gradient(closest-side,rgba(30,28,26,.5),transparent)] blur-2xl [animation-delay:-9s]" />
        </>
      )}
      <div
        className={`hp-salt-lightning absolute inset-0 bg-[#dfe8ff] mix-blend-screen ${
          air.includes("storm") ? "" : "hidden"
        }`}
      />
      <div
        className={`hp-salt-rain absolute inset-[-20%] bg-[repeating-linear-gradient(104deg,transparent_0_11px,rgba(220,230,255,.12)_11px_12px)] ${
          air.includes("rain") ? "" : "hidden"
        }`}
      />
      {/* Your lamp: a warm pool of light that wanders as you look. */}
      <div
        className={`absolute inset-0 overflow-hidden ${fade} ${
          air.includes("lamp") && !isLampOut ? "" : "opacity-0"
        }`}
      >
        <div className="hp-salt-lamp absolute top-[35%] left-[10%] -mt-[45vmax] -ml-[45vmax] size-[90vmax] rounded-full bg-[radial-gradient(closest-side,rgba(255,226,184,.28),rgba(255,226,184,.08)_55%,transparent)] mix-blend-screen" />
      </div>
      {air.includes("glints") &&
        GLINTS.map((place) => (
          <span
            key={place}
            className={`hp-salt-glint absolute size-1.5 rotate-45 bg-white shadow-[0_0_6px_2px_rgba(255,255,255,.7)] ${place}`}
          />
        ))}
      {air.includes("dust") &&
        MOTES.map((place) => (
          <span
            key={place}
            className={`hp-hangar-mote absolute size-1 rounded-full bg-[#fff1d6] shadow-[0_0_6px_1px_rgba(255,230,190,.5)] ${place}`}
          />
        ))}
      {air.includes("embers") &&
        EMBERS.map((place) => (
          <span
            key={place}
            className={`hp-hangar-mote absolute size-1 rounded-full bg-[#ffb35c] shadow-[0_0_8px_2px_rgba(255,120,40,.7)] ${place}`}
          />
        ))}
    </>
  );
}
