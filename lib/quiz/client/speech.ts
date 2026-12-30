import { pickVoice } from "@/lib/game-kit/voice";

// Reads aloud with the iPad's own voice, and only a voice that is on it: an
// online one would send what is read, a child's name included, to a company.
// Dunno's real voices are clips (voice.ts). This is for when there is none.

/**
 * finished: read to the end. stopped: cut short by us. silent: the voice never
 * started, so nobody heard it.
 */
export type Said = "finished" | "stopped" | "silent";

export interface Voice {
  /** Always settles, even if iOS never says it is done. */
  say(text: string, onWord?: (index: number) => void): Promise<Said>;
  hush(): void;
  /** Whose ears it is for: every child picks a voice of their own. */
  forKid?(kidId: string): void;
  /** These are likely to be said soon. */
  ready?(texts: readonly string[]): void;
}

const NEVER_STARTED_MS = 4_000;
/** How long the list of voices may be empty before there are none. */
const NO_VOICES_MS = 1_500;
const LOOK_MS = 100;
/** How long the voice may be quiet before it must have finished. */
const QUIET_MS = 900;
/** With no word marks by now, the words are followed by the clock. */
const NO_MARKS_MS = 700;
/** For words they follow with a finger or an eye: slow, for new readers. */
const FOLLOWED_RATE = 0.7;
/** For everything else that is said. */
const SAID_RATE = 0.82;
/** How long a letter takes at `FOLLOWED_RATE`. */
const LETTER_MS = 84;

/** Which word of `text` the letter at `at` belongs to. */
export function wordAt(text: string, at: number): number {
  const before = text.slice(0, at + 1).trim();
  return before === "" ? 0 : before.split(/\s+/).length - 1;
}

/** Where a voice that gives no marks has probably got to. */
export function guessedWord(text: string, elapsedMs: number): number {
  return wordAt(text, Math.min(text.length - 1, elapsedMs / LETTER_MS));
}

function synth(): SpeechSynthesis | null {
  return typeof window !== "undefined" && "speechSynthesis" in window
    ? window.speechSynthesis
    : null;
}

/**
 * iOS only lets this voice start later if it has once started in a tap. So the
 * first tap has it say nothing at all.
 */
export function primeDeviceVoice(): void {
  try {
    if (typeof SpeechSynthesisUtterance === "undefined") return;
    const nothing = new SpeechSynthesisUtterance(" ");
    nothing.volume = 0;
    synth()?.speak(nothing);
  } catch {
    // Then it stays quiet, and the words are there to be read.
  }
}

export function createDeviceVoice(): Voice {
  // Held on to: Safari drops a line nobody holds, half said.
  let current: {
    line: SpeechSynthesisUtterance;
    end: (how: Said) => void;
  } | null = null;

  function hush() {
    const old = current;
    current = null;
    try {
      synth()?.cancel();
    } catch {
      // Nothing was being said.
    }
    old?.end("stopped");
  }

  // Asked for early: an iPad only fills in its list once it is asked.
  try {
    synth()?.getVoices();
  } catch {
    // It is asked again before the first line.
  }

  function say(text: string, onWord?: (index: number) => void): Promise<Said> {
    hush();
    const voice = synth();
    if (!voice || typeof SpeechSynthesisUtterance === "undefined" || !text) {
      return Promise.resolve("silent");
    }
    return new Promise((resolve) => {
      const line = new SpeechSynthesisUtterance(text);
      let asked = Date.now();
      let isAsked = false;
      let started: number | null = null;
      let lastHeard = asked;
      let hasMarks = false;
      let isOver = false;
      const longest = 6_000 + text.length * 190;

      const end = (how: Said) => {
        if (isOver) return;
        isOver = true;
        clearInterval(watch);
        if (current?.line === line) current = null;
        resolve(how);
      };
      const giveUp = (how: Said) => {
        end(how);
        try {
          voice.cancel();
        } catch {
          // It had stopped.
        }
      };
      const watch = setInterval(() => {
        const now = Date.now();
        if (!isAsked) return begin();
        if (started === null) {
          if (now - asked > NEVER_STARTED_MS) giveUp("silent");
          return;
        }
        if (voice.speaking) lastHeard = now;
        // Cancelled too: it may only have been slow, and would talk on.
        if (now - lastHeard > QUIET_MS) return giveUp("finished");
        if (now - asked > longest) return giveUp("finished");
        if (onWord && !hasMarks && now - started > NO_MARKS_MS) {
          onWord(guessedWord(text, now - started));
        }
      }, LOOK_MS);

      current = { line, end };
      line.onstart = () => {
        started = Date.now();
        lastHeard = started;
        onWord?.(0);
      };
      line.onboundary = (event) => {
        if (isOver || (event.name && event.name !== "word")) return;
        hasMarks = true;
        onWord?.(wordAt(text, event.charIndex));
      };
      line.onend = () => end("finished");
      line.onerror = () => end(started === null ? "silent" : "stopped");
      function begin() {
        try {
          const voices = voice!.getVoices();
          const chosen = pickVoice(voices, { isOnDevice: true });
          if (!chosen) {
            // Without one named, the browser may well take an online one.
            const isLate = Date.now() - asked > NO_VOICES_MS;
            if (voices.length > 0 || isLate) end("silent");
            return;
          }
          isAsked = true;
          asked = Date.now();
          line.voice = chosen;
          line.lang = chosen.lang;
          line.rate = onWord ? FOLLOWED_RATE : SAID_RATE;
          // Left paused by a call or the app switcher, it would stay silent.
          if (voice!.paused) voice!.resume();
          voice!.speak(line);
        } catch {
          end("silent");
        }
      }
      begin();
    });
  }

  return { say, hush };
}
