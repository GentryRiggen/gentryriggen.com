import { FOCUS } from "./look";

interface SwitchProps {
  label: string;
  isOn: boolean;
  testId: string;
  onToggle: () => void;
}

/** A setting's on/off switch. */
export default function Switch({ label, isOn, testId, onToggle }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      data-testid={testId}
      onClick={onToggle}
      className={`flex min-h-14 touch-manipulation items-center justify-between gap-2 border-b border-[#262b33] text-left text-base ${FOCUS}`}
    >
      {label}
      <span
        aria-hidden="true"
        className={`relative h-6 w-11 shrink-0 rounded-[2px] border transition-colors ${
          isOn
            ? "border-[var(--hp-neon,#e4ff1a)] bg-[var(--hp-neon,#e4ff1a)]"
            : "border-[#3a414c] bg-black"
        }`}
      >
        <span
          className={`absolute top-[3px] left-[3px] h-4 w-4 rounded-[1px] transition-transform ${
            isOn ? "translate-x-5 bg-black" : "bg-[#98a2b0]"
          }`}
        />
      </span>
    </button>
  );
}
