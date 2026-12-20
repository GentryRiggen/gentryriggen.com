import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import Icon from "./look/icons";
import { GLASS } from "./look/palette";

interface FlightSoonProps {
  onBack: () => void;
}

/** Stands in for the flight screen until it lands (Task 11). */
export default function FlightSoon({ onBack }: FlightSoonProps) {
  return (
    <div
      data-testid="flight-soon"
      className={`flex h-full items-center justify-center bg-gradient-to-b from-[#4f95dc] to-[#cfe3f1] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        className={`${GLASS} flex flex-col items-center gap-4 rounded-3xl p-8`}
      >
        <Icon name="fly" className="size-12 text-[#ff7a3d]" />
        <p className="text-lg font-semibold text-slate-800">
          Flying comes next
        </p>
        <button
          type="button"
          onClick={onBack}
          className="flex h-12 items-center gap-2 rounded-full bg-[#2f7fd8] pr-6 pl-4 font-semibold text-white active:scale-95"
        >
          <Icon name="back" className="size-5" />
          Hangar
        </button>
      </div>
    </div>
  );
}
