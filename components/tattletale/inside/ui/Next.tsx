import { MAIN, QUIET } from "../../ui/style";

interface NextProps {
  /** The same again, and the other way round. */
  again: string;
  other: string;
  onAgain: () => void;
  onOther?: () => void;
}

/** What comes after a round: two ways on, or one if somebody else decides. */
export default function Next({ again, other, onAgain, onOther }: NextProps) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4">
      {onOther && (
        <button
          type="button"
          data-testid="other"
          onClick={onOther}
          className={QUIET}
        >
          {other}
        </button>
      )}
      <button
        type="button"
        data-testid="next"
        onClick={onAgain}
        className={MAIN}
      >
        {onOther ? again : "Again!"}
      </button>
    </div>
  );
}
