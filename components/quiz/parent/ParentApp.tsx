"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import AdminGate from "@/components/admin/AdminGate";
import SignInForm from "@/components/admin/SignInForm";
import { getSignedIn } from "@/lib/firebase/client";
import { apiBase } from "@/lib/quiz/client/api";
import { isInFrame } from "@/lib/quiz/client/frame";
import { readDeviceKey } from "@/lib/quiz/client/deviceKey";
import { createParentApi, type ParentApi } from "@/lib/quiz/client/parentApi";
import { createClips, type Clips } from "@/lib/quiz/client/parentClips";
import {
  createParentSession,
  type ParentSession,
} from "@/lib/quiz/client/parentSession";
import { QUIZ_NAME } from "@/lib/quiz/name";
import { dunnoDisplay, dunnoReading } from "../fonts";
import { DISPLAY } from "../look";
import AllQuestions from "./AllQuestions";
import Children from "./Children";
import { DANGER, FIELD, LINE, MAIN_BUTTON, PAGE, SOFT } from "./look";
import OpenOnPhone from "./OpenOnPhone";
import { ClipsContext } from "./PlayButton";
import RoundReview, { type Draft } from "./RoundReview";
import Rounds from "./Rounds";
import SetUp from "./SetUp";
import { Heading, Pending, Told } from "./ui";
import { useLoad } from "./useLoad";
import { TABS, usePlace, type Place } from "./usePlace";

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

export default function ParentApp() {
  // null while the page is only its HTML, when nobody can say.
  const isPaired = useSyncExternalStore(
    onStorage,
    () => readDeviceKey() !== null,
    () => null
  );
  // Another site may have put this page in its own, to have it tapped blind.
  const isFramed = useSyncExternalStore(never, isInFrame, () => false);
  if (isFramed) {
    return (
      <a href="/dunno/parent" target="_top">
        Open {QUIZ_NAME} for grown-ups
      </a>
    );
  }
  return (
    <div className={`${dunnoDisplay.variable} ${dunnoReading.variable}`}>
      {isPaired === null ? (
        <div className={`min-h-screen ${PAGE}`} />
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

  useEffect(() => {
    const check = () => {
      if (document.visibilityState === "visible") void session.check();
    };
    check();
    const timer = setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      session.close();
      clips.dispose();
    };
  }, [clips, session]);
  useEffect(() => {
    if (isAsking) clips.stop();
  }, [clips, isAsking]);

  return (
    <ClipsContext.Provider value={clips}>
      {isAsking && (
        <main className="mx-auto max-w-sm space-y-4 px-4 py-10">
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

function Pages({ api }: { api: ParentApi }) {
  const [place, go] = usePlace();
  const [told, setTold] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const kids = useLoad(useCallback(() => api.kids(), [api]));

  const to = (next: Place, isInstead?: boolean) => {
    setTold(null);
    go(next, isInstead);
  };
  // One round at a time, with nothing else to press.
  const isInRound = place.at === "round";
  const tab = place.at === "questions" ? "setup" : place.at;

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
      case "questions":
        page = <AllQuestions api={api} onBack={() => to({ at: "setup" })} />;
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
              go({ at: "rounds" });
            }}
            onBack={() => to({ at: "rounds" })}
          />
        );
    }
  }

  return (
    <div className={`mx-auto max-w-6xl px-4 ${isInRound ? "" : "pb-10"}`}>
      {!isInRound && (
        <nav aria-label="Pages" className={`mb-6 flex gap-7 border-b ${LINE}`}>
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? "page" : undefined}
              onClick={() => to({ at: id })}
              className={`-mb-px min-h-11 touch-manipulation border-b-3 text-lg focus-visible:outline-3 ${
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
        {told && !isInRound && <Told>{told}</Told>}
        {page}
      </main>
    </div>
  );
}
