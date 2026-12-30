"use client";

import { useEffect, useState, type ReactNode } from "react";
import SignInForm, {
  ADMIN_LOOK,
  type SignInLook,
} from "@/components/admin/SignInForm";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { isAdminUser } from "@/lib/analytics/admin";
import { setExcluded } from "@/lib/analytics/exclude";
import { safeLocalStorage } from "@/lib/analytics/storage";
import { signOutUser, watchAuth } from "@/lib/firebase/client";
import { isFirebaseConfigured } from "@/lib/firebase/config";

type State =
  | { kind: "loading" }
  | { kind: "unconfigured" }
  | { kind: "signedOut" }
  | { kind: "denied"; email: string }
  | { kind: "admin"; email: string };

const ADMIN_PAGE = "bg-white text-gray-900 dark:bg-gray-950 dark:text-gray-100";

interface AdminGateProps {
  title: string;
  /** Only ever on the page once the admin is signed in. */
  children: ReactNode;
  /** Said above the email and password. */
  note?: string;
  look?: { page: string; width: string; title: string; form: SignInLook };
}

/** The admin's sign-in, and behind it whatever only the admin may see. */
export default function AdminGate({
  title,
  children,
  note,
  look,
}: AdminGateProps) {
  const page = look?.page ?? ADMIN_PAGE;
  const [state, setState] = useState<State>(() =>
    isFirebaseConfigured() ? { kind: "loading" } : { kind: "unconfigured" }
  );

  useEffect(() => {
    if (!isFirebaseConfigured()) return;
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    void watchAuth((user) => {
      if (cancelled) return;
      if (!user) {
        // Keep the "Not authorized" message when our own sign-out echoes back.
        setState((prev) =>
          prev.kind === "denied" ? prev : { kind: "signedOut" }
        );
      } else if (isAdminUser(user)) {
        setExcluded(safeLocalStorage());
        setState({ kind: "admin", email: user.email ?? "" });
      } else {
        setState({ kind: "denied", email: user.email ?? "unknown account" });
        // Best effort: a failed sign-out must not become an unhandled rejection.
        signOutUser().catch(() => {});
      }
    }).then((stop) => {
      if (cancelled) stop();
      else unsubscribe = stop;
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  if (state.kind === "admin") {
    return (
      <div className={`min-h-dvh ${page}`}>
        <header
          className={`mx-auto flex items-center justify-between gap-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-4 ${SAFE_SIDES} ${look?.width ?? "max-w-5xl"}`}
        >
          <h1 className={`text-xl ${look?.title ?? "font-semibold"}`}>
            {title}
          </h1>
          <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
            <span className="hidden sm:inline">{state.email}</span>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="min-h-11 rounded-md border border-gray-300 px-3 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
            >
              Sign out
            </button>
          </div>
        </header>
        {children}
      </div>
    );
  }

  return (
    <main
      className={`flex min-h-dvh items-center justify-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES} ${page}`}
    >
      <div className="w-full max-w-sm space-y-4 text-center">
        <h1 className={`text-2xl ${look?.title ?? "font-semibold"}`}>
          {title}
        </h1>
        {state.kind === "loading" && (
          <p className="text-gray-600 dark:text-gray-400">Checking sign-in…</p>
        )}
        {state.kind === "unconfigured" && (
          <p className="text-gray-600 dark:text-gray-400">
            Firebase is not configured for this build.
          </p>
        )}
        {state.kind === "denied" && (
          <p role="alert" className={(look?.form ?? ADMIN_LOOK).error}>
            Not authorized: {state.email} is not an admin account.
          </p>
        )}
        {note && (state.kind === "signedOut" || state.kind === "denied") && (
          <p>{note}</p>
        )}
        {(state.kind === "signedOut" || state.kind === "denied") && (
          <SignInForm
            look={look?.form}
            onStart={() =>
              setState((prev) =>
                prev.kind === "denied" ? { kind: "signedOut" } : prev
              )
            }
          />
        )}
      </div>
    </main>
  );
}
