import type { ModuleId } from "@/lib/hardpoint/run/modules";

interface ModuleIconProps {
  id: ModuleId;
  className?: string;
}

/** Flat amber ink with sky-blue accents, like the order art. */
const INK = "fill-[#ffc145]";
const LINE = "fill-none stroke-[#ffc145] [stroke-linecap:round]";
const SKY = "fill-[#7dd3fc]";
const SKY_LINE = "fill-none stroke-[#7dd3fc] [stroke-linecap:round]";

/** A braced steel frame. */
function ReinforcedFrame() {
  return (
    <>
      <rect
        x={6}
        y={6}
        width={20}
        height={20}
        rx={2}
        strokeWidth={3}
        className={LINE}
      />
      <path d="M8 8 L24 24 M24 8 L8 24" strokeWidth={2.5} className={LINE} />
      {[7, 25].map((x) =>
        [7, 25].map((y) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={2} className={SKY} />
        ))
      )}
    </>
  );
}

/** Crosshairs with a signal coming in. */
function TargetingUplink() {
  return (
    <>
      <circle cx={15} cy={17} r={8} strokeWidth={2.5} className={LINE} />
      <path
        d="M15 6 V11 M15 23 V28 M4 17 H9 M21 17 H26"
        strokeWidth={2.5}
        className={LINE}
      />
      <circle cx={15} cy={17} r={2.5} className={INK} />
      <path d="M23 4 A6 6 0 0 1 29 10" strokeWidth={2} className={SKY_LINE} />
      <path d="M23 8 A2 2 0 0 1 25 10" strokeWidth={2} className={SKY_LINE} />
    </>
  );
}

/** A bolt racing forward. */
function QuickDeploy() {
  return (
    <>
      <path d="M19 3 L8 18 H15 L12 29 L25 12 H18 Z" className={INK} />
      <path
        d="M3 11 H7 M2 17 H6 M4 23 H8"
        strokeWidth={2}
        className={SKY_LINE}
      />
    </>
  );
}

/** A gear with a plus: parts turned into power. */
function SalvageRig() {
  const teeth = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <>
      {teeth.map((deg) => (
        <rect
          key={deg}
          x={13.5}
          y={4}
          width={5}
          height={6}
          rx={1}
          transform={`rotate(${deg} 16 16)`}
          className={INK}
        />
      ))}
      <circle cx={16} cy={16} r={8.5} className={INK} />
      <rect x={14.5} y={11} width={3} height={10} rx={1} className={SKY} />
      <rect x={11} y={14.5} width={10} height={3} rx={1} className={SKY} />
    </>
  );
}

/** A wrench and a loose bolt. */
function SpareParts() {
  return (
    <>
      <path
        d="M6 26 L17 15 A6 6 0 0 1 25 5 L21 9 L23 11 L27 7 A6 6 0 0 1 19 17 L8 28 Z"
        className={INK}
      />
      <path d="M6 6 L10 4 L12 8 L8 10 Z" className={SKY} />
      <path d="M24 22 L28 24 L26 28 L22 26 Z" className={SKY} />
    </>
  );
}

/** An antenna, its signal struck through. */
function SignalJammer() {
  return (
    <>
      <path d="M16 14 V28 M11 28 H21" strokeWidth={3} className={LINE} />
      <circle cx={16} cy={12} r={3} className={INK} />
      <path d="M9 6 A9 9 0 0 0 9 18" strokeWidth={2} className={SKY_LINE} />
      <path d="M23 6 A9 9 0 0 1 23 18" strokeWidth={2} className={SKY_LINE} />
      <path d="M5 4 L27 26" strokeWidth={3} className={LINE} />
    </>
  );
}

/** A gun barrel with heat coming off it. */
function HotBarrels() {
  return (
    <>
      <rect x={4} y={17} width={18} height={7} rx={2} className={INK} />
      <rect x={22} y={18.5} width={6} height={4} rx={1} className={INK} />
      <path
        d="M8 13 Q6 10 8 7 M13 13 Q11 10 13 7 M18 13 Q16 10 18 7"
        strokeWidth={2}
        className={SKY_LINE}
      />
      <rect x={7} y={24} width={4} height={5} rx={1} className={INK} />
    </>
  );
}

/** A fan of cards, one more than usual. */
function DeepHand() {
  return (
    <>
      {[-24, -8, 8, 24].map((deg, i) => (
        <rect
          key={deg}
          x={12}
          y={6}
          width={9}
          height={14}
          rx={1.5}
          transform={`rotate(${deg} 16 26)`}
          className={i === 3 ? SKY : INK}
        />
      ))}
    </>
  );
}

/** A ghost with a cloak's ragged hem. */
function GhostProtocol() {
  return (
    <>
      <path
        d="M7 28 V15 A9 9 0 0 1 25 15 V28 L22 25 L19 28 L16 25 L13 28 L10 25 Z"
        className={INK}
      />
      <circle cx={12.5} cy={15} r={2} className="fill-[#0b0f14]" />
      <circle cx={19.5} cy={15} r={2} className="fill-[#0b0f14]" />
      <path d="M2 10 H6 M2 16 H5" strokeWidth={2} className={SKY_LINE} />
    </>
  );
}

/** A mech leg on a spring. */
function ServoLegs() {
  return (
    <>
      <rect x={11} y={3} width={10} height={7} rx={2} className={INK} />
      <path
        d="M16 10 L11 13 L21 16 L11 19 L21 22"
        strokeWidth={2.5}
        className={SKY_LINE}
      />
      <path d="M16 22 V24" strokeWidth={3} className={LINE} />
      <path d="M8 24 H22 L26 29 H8 Z" className={INK} />
    </>
  );
}

/** A riveted shield plate. */
function ScrapShield() {
  return (
    <>
      <path
        d="M16 3 L27 7 V15 C27 22 22 26 16 29 C10 26 5 22 5 15 V7 Z"
        className={INK}
      />
      <path
        d="M16 7 V25 M9 13 H23"
        strokeWidth={2}
        className="fill-none stroke-[#7c4204]"
      />
      <circle cx={10} cy={9} r={1.5} className={SKY} />
      <circle cx={22} cy={9} r={1.5} className={SKY} />
    </>
  );
}

/** An eye on a lane. */
function IntelFeed() {
  return (
    <>
      <path d="M3 16 Q16 4 29 16 Q16 28 3 16 Z" className={INK} />
      <circle cx={16} cy={16} r={5} className="fill-[#0b0f14]" />
      <circle cx={16} cy={16} r={2.5} className={SKY} />
      <path d="M16 2 V5 M16 27 V30" strokeWidth={2} className={SKY_LINE} />
    </>
  );
}

const ART: Record<ModuleId, () => React.JSX.Element> = {
  reinforcedFrame: ReinforcedFrame,
  targetingUplink: TargetingUplink,
  quickDeploy: QuickDeploy,
  salvageRig: SalvageRig,
  spareParts: SpareParts,
  signalJammer: SignalJammer,
  hotBarrels: HotBarrels,
  deepHand: DeepHand,
  ghostProtocol: GhostProtocol,
  servoLegs: ServoLegs,
  scrapShield: ScrapShield,
  intelFeed: IntelFeed,
};

/** A module's flat icon, in a 32x32 box. */
export default function ModuleIcon({ id, className = "" }: ModuleIconProps) {
  const Art = ART[id];
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <Art />
    </svg>
  );
}
