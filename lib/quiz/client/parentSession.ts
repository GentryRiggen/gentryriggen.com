/** The grown-up's sign-in, as Firebase has it. */
export interface SignedIn {
  token: string;
  /** When the password was last typed. */
  signedInAt: number;
}

export interface ParentSession {
  /** Waits for the password when it was typed too long ago. null: signed out. */
  token(): Promise<string | null>;
  /** The function wants the password. false: they signed out instead. */
  askAgain(): Promise<boolean>;
  isAsking(): boolean;
  subscribe(listener: () => void): () => void;
  /** Asks now if it is time to, before anybody has pressed anything. */
  check(): Promise<void>;
  /** The password was right. */
  passed(): void;
  close(): void;
}

const HOUR = 60 * 60 * 1000;
/** The function's limit is 12 hours. A little early beats being refused. */
export const SIGN_IN_LASTS_MS = 12 * HOUR - 5 * 60 * 1000;

/**
 * Keeps a sign-in no older than the function accepts. Whatever was being sent
 * waits for the password and then goes, so nothing that was chosen is lost.
 */
export function createParentSession(
  read: () => Promise<SignedIn | null>,
  now: () => number = Date.now
): ParentSession {
  const listeners = new Set<() => void>();
  let isAsking = false;
  let waiting: ((isIn: boolean) => void)[] = [];
  // By this phone's own clock: one that is wrong mustn't ask for ever.
  let passedAt = -Infinity;

  const settle = (isIn: boolean) => {
    const done = waiting;
    waiting = [];
    isAsking = false;
    for (const listener of Array.from(listeners)) listener();
    for (const resolve of done) resolve(isIn);
  };
  const isOld = ({ signedInAt }: SignedIn) =>
    Math.min(now() - signedInAt, now() - passedAt) >= SIGN_IN_LASTS_MS;

  const askAgain = () =>
    new Promise<boolean>((resolve) => {
      waiting.push(resolve);
      if (isAsking) return;
      isAsking = true;
      for (const listener of Array.from(listeners)) listener();
    });

  return {
    async token() {
      // Anything else that is sent meanwhile waits for the same password.
      if (isAsking && !(await askAgain())) return null;
      const signedIn = await read();
      if (!signedIn) return null;
      if (!isOld(signedIn)) return signedIn.token;
      if (!(await askAgain())) return null;
      return (await read())?.token ?? null;
    },
    askAgain,
    isAsking: () => isAsking,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async check() {
      const signedIn = await read().catch(() => null);
      if (signedIn && isOld(signedIn)) void askAgain();
    },
    passed() {
      passedAt = now();
      settle(true);
    },
    close: () => settle(false),
  };
}
