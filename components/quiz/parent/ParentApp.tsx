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
import Devices from "./Devices";
import { DANGER, FIELD, LINE, MAIN_BUTTON, PAGE, SOFT } from "./look";
import OpenOnPhone from "./OpenOnPhone";
import PastRounds from "./PastRounds";
import { ClipsContext } from "./PlayButton";
import RoundReview, { type Draft } from "./RoundReview";
import { Heading, Pending, Told } from "./ui";
import { useLoad } from "./useLoad";
import { TABS, usePlace, type Tab } from "./usePlace";
import WaitingRounds from "./WaitingRounds";

const SIGN_IN_LOOK = {
  page: PAGE,
  width: "max-w-2xl",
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
  // The tab a round was opened from, to go back to.
  const from = useRef<Tab>("waiting");

  const toTab = (tab: Tab) => {
    setTold(null);
    from.current = tab;
    go({ at: tab });
  };
  const open = (id: string) => {
    setTold(null);
    go({ at: "round", id });
  };
  const tab = place.at === "round" ? null : place.at;

  let page;
  if (!kids.value) {
    page = <Pending failure={kids.failure} onAgain={kids.again} />;
  } else {
    const list = kids.value.kids;
    switch (place.at) {
      case "waiting":
        page = (
          <WaitingRounds api={api} kids={list} onOpen={open} onTab={toTab} />
        );
        break;
      case "past":
        page = <PastRounds api={api} kids={list} onOpen={open} />;
        break;
      case "children":
        page = <Children api={api} kids={list} onChanged={kids.again} />;
        break;
      case "ipads":
        page = <Devices api={api} />;
        break;
      case "questions":
        page = <AllQuestions api={api} />;
        break;
      case "round":
        page = (
          <RoundReview
            key={place.id}
            api={api}
            roundId={place.id}
            kids={list}
            drafts={drafts}
            onDraft={(key, draft) =>
              setDrafts((all) => ({ ...all, [key]: draft }))
            }
            onDone={(said) => {
              setTold(said);
              go({ at: from.current });
            }}
            onBack={() => toTab(from.current)}
          />
        );
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pb-6">
      <nav
        aria-label="Pages"
        className={`mb-5 flex justify-between gap-1 border-b sm:justify-start sm:gap-6 ${LINE}`}
      >
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? "page" : undefined}
            onClick={() => toTab(id)}
            className={`-mb-px min-h-11 touch-manipulation border-b-3 text-[0.95rem] focus-visible:outline-3 ${
              tab === id
                ? "border-current font-bold"
                : `border-transparent font-medium ${SOFT}`
            }`}
          >
            {label}
          </button>
        ))}
      </nav>
      <main className="space-y-4">
        {told && tab && <Told>{told}</Told>}
        {page}
      </main>
    </div>
  );
}
