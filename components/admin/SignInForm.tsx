"use client";

import { useState, type FormEvent } from "react";
import { signInWithEmail } from "@/lib/firebase/client";
import { CODE_RESTART, isWrongCode, WRONG_CODE } from "@/lib/firebase/mfa";

export interface SignInLook {
  field: string;
  button: string;
  error: string;
}

export const ADMIN_LOOK: SignInLook = {
  field:
    "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100",
  button:
    "w-full rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-400",
  error: "text-red-600 dark:text-red-400",
};

interface SignInFormProps {
  /** The password was sent. */
  onStart?: () => void;
  /** Signed in, authenticator code and all. */
  onDone?: () => void;
  look?: SignInLook;
}

/** The admin's email and password, then a code when one is set up. */
export default function SignInForm({
  onStart,
  onDone,
  look = ADMIN_LOOK,
}: SignInFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  /** Set while the authenticator code is asked for. */
  const [finishCode, setFinishCode] = useState<
    ((code: string) => Promise<void>) | null
  >(null);
  const [code, setCode] = useState("");

  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    onStart?.();
    // One generic message for every failure: never say which part was wrong
    // and never surface the raw Firebase error.
    signInWithEmail(email, password)
      .then((result) => {
        setPassword("");
        if (result.kind === "code") setFinishCode(() => result.finish);
        else onDone?.();
      })
      .catch(() => {
        setPassword("");
        setError("Incorrect email or password.");
      })
      .finally(() => setSubmitting(false));
  }

  function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !finishCode) return;
    setError(null);
    setSubmitting(true);
    finishCode(code)
      .then(() => {
        setFinishCode(null);
        onDone?.();
      })
      .catch((err: unknown) => {
        if (isWrongCode(err)) {
          setError(WRONG_CODE);
        } else {
          setFinishCode(null);
          setError(CODE_RESTART);
        }
      })
      .finally(() => {
        setCode("");
        setSubmitting(false);
      });
  }

  return (
    <>
      {finishCode ? (
        <form onSubmit={verifyCode} className="space-y-3 text-left">
          <div className="space-y-1">
            <label htmlFor="admin-code" className="block text-sm font-medium">
              Code from your authenticator
            </label>
            <input
              id="admin-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className={look.field}
            />
          </div>
          <button type="submit" disabled={submitting} className={look.button}>
            Verify
          </button>
        </form>
      ) : (
        <form onSubmit={signIn} className="space-y-3 text-left">
          <div className="space-y-1">
            <label htmlFor="admin-email" className="block text-sm font-medium">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={look.field}
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="admin-password"
              className="block text-sm font-medium"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={look.field}
            />
          </div>
          <button type="submit" disabled={submitting} className={look.button}>
            Sign in
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className={`text-sm ${look.error}`}>
          {error}
        </p>
      )}
    </>
  );
}
