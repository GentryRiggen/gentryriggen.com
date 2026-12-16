import { BACKDROP, HEADING, MUTED, SHEET } from "../menu/look";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";

interface InviteCardProps {
  /** What you have to lose. */
  line: string;
  onSignIn: () => void;
  onNotNow: () => void;
}

/** Worth keeping (0.53.0): after training, at Corporal and at Sergeant. */
export default function InviteCard({
  line,
  onSignIn,
  onNotNow,
}: InviteCardProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-invite-title"
      aria-describedby="hp-invite-line"
      data-testid="hp-invite"
      className={`${BACKDROP} items-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className={`${SHEET} hp-rise w-full max-w-sm md:max-w-md md:p-8`}>
        <h2 id="hp-invite-title" className={`${HEADING} text-3xl md:text-4xl`}>
          Keep your game safe
        </h2>
        <p
          id="hp-invite-line"
          className={`mt-3 text-base leading-relaxed md:text-lg ${MUTED}`}
        >
          {line} Sign in with your email and it&apos;s safe online, and the same
          on your phone, tablet and computer. No password.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            data-testid="hp-invite-sign-in"
            onClick={onSignIn}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 text-2xl font-semibold`}
          >
            Sign in
          </button>
          <button
            type="button"
            data-testid="hp-invite-not-now"
            onClick={onNotNow}
            className={`${GHOST_BUTTON} ${DISPLAY} min-h-14 text-2xl`}
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
