import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import Dunno from "../Dunno";
import { DISPLAY, READING } from "../look";

/**
 * What an iPad the children play on gets, always in the children's own mint. No
 * sign-in is offered, and one left behind here opens nothing.
 */
export default function OpenOnPhone() {
  return (
    <main
      className={`flex min-h-dvh flex-col items-center justify-center bg-dunno-paper text-center text-dunno-ink ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <Dunno pose="shrug" className="w-32 sm:w-44" />
      <h1 className={`${DISPLAY} mt-6 text-4xl font-extrabold sm:text-5xl`}>
        Open this on your phone
      </h1>
      <p className={`${READING} mt-3 max-w-md text-xl leading-snug`}>
        The children play on this one, so the grown-up&rsquo;s pages stay shut
        here.
      </p>
      <a
        href="/dunno"
        className={`${DISPLAY} mt-8 inline-flex min-h-14 items-center rounded-full bg-dunno-shade px-7 text-xl font-semibold focus-visible:outline-4`}
      >
        Go and play
      </a>
    </main>
  );
}
