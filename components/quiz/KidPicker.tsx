import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { Kid } from "@/lib/quiz/api";
import { inkOf } from "@/lib/quiz/inks";
import Dunno from "./Dunno";
import Heading from "./Heading";
import Panel from "./ink/Panel";
import { DISPLAY, READING, SLAB, shown } from "./look";
import { useStray } from "./useStray";

interface KidPickerProps {
  kids: Kid[];
  onPick: (kid: Kid) => void;
}

/** Whose turn is it? Each has their own color. Nothing says how anybody does. */
export default function KidPicker({ kids, onPick }: KidPickerProps) {
  const isStray = useStray();
  return (
    <div
      className={`relative isolate flex h-full flex-col overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <Heading
        className={`${DISPLAY} mx-auto mt-auto pt-8 text-center text-5xl font-semibold tracking-tight text-dunno-ink sm:text-7xl`}
      >
        Who&rsquo;s this?
      </Heading>
      <div className="mx-auto mt-10 mb-auto grid w-full max-w-xl gap-4 pb-10 sm:gap-6 sm:mt-14 dunno-wide:mt-10 dunno-wide:max-w-5xl dunno-wide:grid-cols-2 ">
        {kids.length === 0 && (
          <p
            className={`${READING} text-center text-2xl text-dunno-ink dunno-wide:col-span-2`}
          >
            I don&rsquo;t know anybody yet. Ask your grown-up to add you on
            their phone.
          </p>
        )}
        {kids.map((kid) => (
          <button
            key={kid.id}
            type="button"
            data-ink={inkOf(kid.color)}
            onClick={() => {
              if (!isStray()) onPick(kid);
            }}
            className={`${SLAB} relative isolate flex min-h-30 items-center gap-5 px-6 py-4 text-left text-4xl leading-none font-semibold text-dunno-ink sm:min-h-40 sm:gap-8 sm:px-9 sm:text-5xl`}
          >
            <Panel />
            <Dunno pose="idle" className="w-18 sm:w-24" />
            <span className="min-w-0 break-words">{shown(kid.name)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
