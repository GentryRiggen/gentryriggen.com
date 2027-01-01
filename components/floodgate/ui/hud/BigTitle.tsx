import { DISPLAY, LEGIBLE } from "./kit";

interface BigTitleProps {
  title: string;
  under: string;
  testId: string;
}

/** A milestone or a new year, as a film shows its title: free over the valley,
 * then gone. */
export default function BigTitle({ title, under, testId }: BigTitleProps) {
  return (
    <div
      role="status"
      data-testid={testId}
      // safe-area-ok: a third of the way down, in the middle
      className={`pointer-events-none absolute inset-x-0 top-[19%] flex flex-col items-center gap-3 px-20 text-center text-balance text-[#f4eee0] fg-phone:top-[17%] fg-phone:gap-1.5 fg-phone:px-14 ${LEGIBLE}`}
    >
      <p
        className={`fg-rank text-7xl fg-phone:text-[2rem] fg-phone:landscape:text-3xl ${DISPLAY}`}
      >
        {title}
      </p>
      <p className="fg-rank-under text-2xl leading-tight font-semibold fg-phone:text-base">
        {under}
      </p>
    </div>
  );
}
