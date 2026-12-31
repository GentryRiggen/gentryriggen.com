import { DISPLAY, Mark, Plate, Push } from "./kit";

interface AwakeProps {
  name: string;
  onNext: () => void;
  onHold: () => void;
  onStay: () => void;
}

/** The whole valley is awake: where to now? Low down, and never in the way. */
export default function Awake({ name, onNext, onHold, onStay }: AwakeProps) {
  return (
    <div data-testid="awake" className="fg-rise">
      <Plate className="flex flex-col items-center gap-2.5 px-4 py-3.5 sm:gap-3 sm:px-6 sm:py-4 max-sm:w-56 max-sm:px-3 landscape:w-64 landscape:px-4 short:!w-52 short:gap-2 short:p-3">
        <p
          className={`${DISPLAY} text-center text-3xl leading-none text-balance sm:text-4xl short:text-2xl`}
        >
          {name} is awake!
        </p>
        <div className="flex gap-2 sm:gap-3 max-sm:w-full max-sm:flex-wrap landscape:w-full landscape:flex-wrap short:gap-2">
          <Push
            tone="brass"
            testId="awake-next"
            onClick={onNext}
            className="!gap-1.5 !px-3 max-sm:w-full sm:!px-5 landscape:w-full"
          >
            Next valley
            <Mark is="next" className="size-6" />
          </Push>
          <Push
            testId="awake-hold"
            onClick={onHold}
            className="!px-2 max-sm:flex-1 sm:!px-5 landscape:flex-1 landscape:!px-2"
          >
            Hold it!
          </Push>
          <Push
            testId="awake-stay"
            onClick={onStay}
            className="!px-2 max-sm:flex-1 sm:!px-5 landscape:flex-1 landscape:!px-2"
          >
            Stay
          </Push>
        </div>
      </Plate>
    </div>
  );
}
