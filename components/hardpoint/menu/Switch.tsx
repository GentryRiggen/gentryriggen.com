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
      className={`flex min-h-14 touch-manipulation items-center justify-between gap-2 border-b border-white/15 text-left text-base ${FOCUS}`}
    >
      {label}
      <span
        aria-hidden="true"
        className={`relative h-6 w-11 shrink-0 rounded-[4px] border transition-colors ${
          isOn
            ? "border-[var(--hp-neon,#f2c14e)] bg-[var(--hp-neon,#f2c14e)]"
            : "border-white/25 bg-[#0b1118]"
        }`}
      >
        <span
          className={`absolute top-[3px] left-[3px] h-4 w-4 rounded-[1px] transition-transform ${
            isOn ? "translate-x-5 bg-[#0b1118]" : "bg-[#a9b4c2]"
          }`}
        />
      </span>
    </button>
  );
}
