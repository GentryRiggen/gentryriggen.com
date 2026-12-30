"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import AdminGate from "@/components/admin/AdminGate";
import SignInForm from "@/components/admin/SignInForm";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import UpdatePill from "@/components/update/UpdatePill";
import { getSignedIn } from "@/lib/firebase/client";
import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import { apiBase } from "@/lib/quiz/client/api";
import { isInFrame } from "@/lib/quiz/client/frame";
import { readDeviceKey } from "@/lib/quiz/client/deviceKey";
import { createParentApi, type ParentApi } from "@/lib/quiz/client/parentApi";
import { createClips, type Clips } from "@/lib/quiz/client/parentClips";
import {
  createParentSession,
  type ParentSession,
} from "@/lib/quiz/client/parentSession";
import { newClientId } from "@/lib/quiz/client/api";
import { tryingAll } from "@/lib/quiz/client/parentSets";
import { PARENT_VERSION } from "@/lib/quiz/client/parentVersion";
import { QUIZ_NAME } from "@/lib/quiz/name";
import type { ParentSet } from "@/lib/quiz/sets";
import { dunnoDisplay, dunnoReading } from "../fonts";
import { DISPLAY } from "../look";
import AllQuestions from "./AllQuestions";
import Children from "./Children";
import { BEHIND, DANGER, FIELD, LINE, MAIN_BUTTON, PAGE, SOFT } from "./look";
import OpenOnPhone from "./OpenOnPhone";
import { ClipsContext } from "./PlayButton";
import RoundReview, { draftKey, type Draft } from "./RoundReview";
import Rounds from "./Rounds";
import SetPage from "./SetPage";
import Sets from "./Sets";
import SetUp from "./SetUp";
import TryOut from "./TryOut";
import { Heading, Pending, Told } from "./ui";
import { useLoad } from "./useLoad";
import { useBack } from "./useBack";
import { useSetWork } from "./useSetWork";
import { TABS, tabPlace, usePlace, type Place } from "./usePlace";

const SIGN_IN_LOOK = {
  page: PAGE,
  width: "max-w-6xl",
  title: `${DISPLAY} font-bold`,
  form: { field: FIELD, button: `${MAIN_BUTTON} w-full`, error: DANGER },
};

const OWN_PHONE =
  "Only sign in on your own phone, never on the children's iPad.";

/** Paired in another tab counts too. */
const onStorage = (listener: () => void) => {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
};

const never = () => () => undefined;
/** What was chosen is only ever in memory, so there is nowhere to save it. */
const saveNothing = () => undefined;

export default function ParentApp() {
  // null while the page is only its HTML, when nobody can say.
  const isPaired = useSyncExternalStore(
    onStorage,
    () => readDeviceKey() !== null,
    () => null
  );
  // Another site may have put this page in its own, to have it tapped blind.
  const isFramed = useSyncExternalStore(never, isInFrame, () => false);
  // The children's own screen has their mint, and paints itself.
  const isOurs = isPaired !== true;
  useEffect(() => {
    if (!isOurs) return;
    document.body.classList.add(...BEHIND);
    return () => document.body.classList.remove(...BEHIND);
  }, [isOurs]);
  if (isFramed) {
    return (
      <a href="/dunno/parent" target="_top">
        Open {QUIZ_NAME} for grown-ups
      </a>
    );
  }
  return (
    <div
      className={`${dunnoDisplay.variable} ${dunnoReading.variable} touch-manipulation [-webkit-tap-highlight-color:transparent]`}
    >
      {isPaired === null ? (
        <div className={`min-h-dvh ${PAGE}`} />
      ) : isPaired ? (
        <OpenOnPhone />
      ) : (
        <AdminGate
          title={`${QUIZ_NAME} for grown-ups`}
          note={OWN_PHONE}
          look={SIGN_IN_LOOK}
        >
          <SignedIn />
        </AdminGate>
      )}
    </div>
  );
}

interface Services {
  session: ParentSession;
  api: ParentApi;
  clips: Clips;
}

function liveServices(): Services {
  const base = apiBase(window.location.hostname, {
    isProduction: process.env.NODE_ENV === "production",
    isE2e: process.env.NEXT_PUBLIC_E2E === "1",
    override: process.env.NEXT_PUBLIC_QUIZ_API,
  });
  const session = createParentSession(getSignedIn);
  const api = createParentApi(base, session);
  return { session, api, clips: createClips(api.clip) };
}

/**
 * Everything behind the sign-in. It lives in this page's memory only, so
 * signing out, which takes it off the page, leaves nothing behind.
 */
function SignedIn() {
  const [{ session, api, clips }] = useState(liveServices);
  const isAsking = useSyncExternalStore(
    session.subscribe,
    session.isAsking,
    session.isAsking
  );

  const check = useCallback(() => {
    if (document.visibilityState === "visible") void session.check();
  }, [session]);
  useBack(check);
  useEffect(() => {
    check();
    const timer = setInterval(check, 60_000);
    return () => {
      clearInterval(timer);
      session.close();
      clips.dispose();
    };
  }, [check, clips, session]);
  useEffect(() => {
    if (isAsking) clips.stop();
  }, [clips, isAsking]);

  return (
    <ClipsContext.Provider value={clips}>
      {isAsking && (
        <main
          className={`mx-auto max-w-sm space-y-4 pt-10 ${SAFE_SIDES} ${SAFE_BOTTOM}`}
        >
          <Heading>Your password again, please</Heading>
          <p className={SOFT}>
            It has been half a day since you typed it. You&rsquo;ll be right
            back where you were.
          </p>
          <p>{OWN_PHONE}</p>
          <SignInForm look={SIGN_IN_LOOK.form} onDone={session.passed} />
        </main>
      )}
      {/* Out of sight but not gone: what was chosen has to be there after. */}
      <div hidden={isAsking}>
        <Pages api={api} />
      </div>
    </ClipsContext.Provider>
  );
}

/** Before the first question of their own. The function hears of it on saving. */
const emptySet = (id: string, kidId: string): ParentSet => ({
  id,
  title: "",
  topic: "",
  kidIds: [kidId],
  status: "draft",
  version: 0,
  createdAt: Date.now(),
  questions: [],
  isChecked: false,
  isDeleting: false,
});

function Pages({ api }: { api: ParentApi }) {
  const [place, go] = usePlace();
  const [told, setTold] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const kids = useLoad(useCallback(() => api.kids(), [api]));
  const work = useSetWork(api);
  const placeNow = useRef(place);
  useEffect(() => {
    placeNow.current = place;
  });
  const { isUpdateReady, update } = useGameUpdate("dunno/parent", {
    saveNow: saveNothing,
    version: PARENT_VERSION,
  });
  const hasChosen = Object.values(drafts).some(
    ({ choices, picked }) => picked || Object.keys(choices).length > 0
  );

  const to = (next: Place, isInstead?: boolean) => {
    setTold(null);
    go(next, isInstead);
  };
  // One round or set at a time, with nothing else to press.
  const isAlone = place.at === "round" || place.at === "set";
  const tab =
    place.at === "questions" ? "setup" : place.at === "set" ? "sets" : place.at;

  let page;
  if (!kids.value) {
    page = <Pending failure={kids.failure} onAgain={kids.again} />;
  } else {
    const list = kids.value.kids;
    switch (place.at) {
      case "rounds":
        page = (
          <Rounds
            api={api}
            kids={list}
            isBegun={(round) =>
              Object.keys(drafts[draftKey(round)]?.choices ?? {}).length > 0
            }
            onKids={kids.again}
            onTold={(said) => {
              setTold(said);
              window.scrollTo?.({ top: 0 });
            }}
            onOpen={(id, question) =>
              to({ at: "round", id, question: question ?? null })
            }
            onChildren={() => to({ at: "children" })}
          />
        );
        break;
      case "children":
        page = <Children api={api} kids={list} onChanged={kids.again} />;
        break;
      case "setup":
        page = <SetUp api={api} onQuestions={() => to({ at: "questions" })} />;
        break;
      case "sets":
        page = (
          <Sets
            api={api}
            kids={list}
            work={work}
            onMake={(wish) =>
              work.make(wish, (id) => {
                // Only from there: they may be in the middle of something.
                if (placeNow.current.at === "sets")
                  return to({ at: "set", id });
                setTold("Your new set is written. Find it under Sets.");
              })
            }
            onOwn={(kidId) => {
              const id = newClientId();
              work.begin(emptySet(id, kidId));
              to({ at: "set", id });
            }}
            onOpen={(id) => to({ at: "set", id })}
            onChildren={() => to({ at: "children" })}
          />
        );
        break;
      case "set":
        page = (
          <SetPage
            key={place.id}
            api={api}
            setId={place.id}
            kids={list}
            work={work}
            onDone={(said) => {
              setTold(said);
              go({ at: "sets" });
            }}
            onTry={(kid) =>
              to({ at: "try", question: tryingAll(place.id), kid })
            }
            onBack={() => to({ at: "sets" })}
          />
        );
        break;
      case "questions":
        page = (
          <AllQuestions
            api={api}
            onBack={() => to({ at: "setup" })}
            onTry={(question) => to({ at: "try", question, kid: null })}
          />
        );
        break;
      case "try":
        page = (
          <TryOut
            key={`${place.question} ${place.kid}`}
            api={api}
            kids={list}
            kidId={place.kid}
            questionId={place.question}
            onChildren={() => to({ at: "children" })}
          />
        );
        break;
      case "round":
        page = (
          <RoundReview
            key={place.id}
            api={api}
            roundId={place.id}
            questionId={place.question}
            kids={list}
            drafts={drafts}
            onDraft={(key, draft) =>
              setDrafts((all) => ({ ...all, [key]: draft }))
            }
            onQuestion={(question, isNext) =>
              go({ at: "round", id: place.id, question }, isNext)
            }
            onDone={(said) => {
              setTold(said);
              void kids.again();
              // Sent, so there is nothing of it left to lose.
              setDrafts((all) =>
                Object.fromEntries(
                  Object.entries(all).filter(
                    ([key]) => !key.startsWith(`${place.id}-`)
                  )
                )
              );
              go({ at: "rounds" });
            }}
            onTry={(question, kid) => to({ at: "try", question, kid })}
            onBack={() => to({ at: "rounds" })}
          />
        );
    }
  }

  return (
    <div
      className={`mx-auto max-w-6xl ${SAFE_SIDES} ${isAlone ? "" : "pb-[calc(2.5rem+env(safe-area-inset-bottom))]"}`}
    >
      {isUpdateReady && (
        // At the top, where it is over no button that saves or approves, and
        // out of sight while they are in the middle of a round.
        <UpdatePill
          onUpdate={update}
          className={
            isAlone
              ? "hidden"
              : "sticky top-[max(0.5rem,env(safe-area-inset-top))] z-20 mb-5 flex"
          }
          accentClassName="bg-dunno-sun text-dunno-ink focus-visible:ring-dunno-sun"
          detail={
            hasChosen
              ? "You have choices in a round you haven't approved yet. Updating clears them."
              : work.hasUnsaved
                ? "You have changes in a set you haven't saved yet. Updating clears them."
                : work.making && !work.making.said
                  ? "A set is being written. Wait for it before you update."
                  : "It only takes a moment."
          }
        />
      )}
      {!isAlone && (
        <nav
          aria-label="Pages"
          // Five of them, and all in sight on the smallest phone.
          className={`mb-6 flex justify-between border-b sm:justify-start sm:gap-7 ${LINE}`}
        >
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? "page" : undefined}
              onClick={() => to(tabPlace(id))}
              className={`-mb-px min-h-11 touch-manipulation border-b-3 text-[1.0625rem] sm:text-lg focus-visible:outline-3 ${
                tab === id
                  ? "border-current font-bold"
                  : `border-transparent font-medium ${SOFT}`
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      )}
      <main className="space-y-4">
        {told && !isAlone && <Told>{told}</Told>}
        {page}
      </main>
    </div>
  );
}
