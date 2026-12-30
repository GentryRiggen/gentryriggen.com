import type { ParentReply } from "./parentApi";

export interface ClipState {
  /** The answer whose recording this is about. null: none. */
  id: string | null;
  /** ready: it is here, but the phone wants another tap to play it. */
  at: "loading" | "playing" | "ready" | "trouble";
  /** Past their 30 days, as the function told us. */
  gone: readonly string[];
  /** Not there, and nobody knows why. */
  missing: readonly string[];
}

export interface Clips {
  state(): ClipState;
  subscribe(listener: () => void): () => void;
  /** Plays it from the start, or stops it. */
  toggle(answerId: string): void;
  stop(): void;
  /** Stops it, and lets go of what was fetched of it. */
  forget(answerId: string): void;
  /** Forgets every recording. */
  dispose(): void;
}

/** A moment of nothing: what iOS lets start inside the tap. */
const SILENCE =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

const QUIET: ClipState = { id: null, at: "ready", gone: [], missing: [] };

function empty(audio: HTMLAudioElement) {
  audio.removeAttribute("src");
  audio.load();
}

/**
 * One recording at a time, fetched with the grown-up's sign-in and kept only in
 * this page's memory. There is no link to one that works anywhere else.
 */
export function createClips(
  load: (answerId: string) => Promise<ParentReply<Blob>>,
  createAudio: () => HTMLAudioElement = () => new Audio()
): Clips {
  const listeners = new Set<() => void>();
  const urls = new Map<string, string>();
  let state = QUIET;
  let audio: HTMLAudioElement | null = null;
  // Goes up with every tap, so what an earlier one fetched stays quiet.
  let tap = 0;

  const set = (next: Partial<ClipState>) => {
    state = { ...state, ...next };
    for (const listener of Array.from(listeners)) listener();
  };
  const stop = () => {
    tap += 1;
    audio?.pause();
    if (state.id !== null) set({ id: null });
  };

  async function play(id: string) {
    tap += 1;
    const mine = tap;
    if (!audio) {
      const made = createAudio();
      // The silence ends too, but not while one is "playing".
      const isOn = () => state.id !== null && state.at === "playing";
      made.addEventListener("ended", () => {
        if (isOn()) set({ id: null });
      });
      // A call, another app or the lock screen. Told late, so it may be about
      // the one before, when the next is already on.
      made.addEventListener("pause", () => {
        if (isOn() && made.paused) set({ id: null });
      });
      made.addEventListener("error", () => {
        if (isOn()) set({ at: "trouble" });
      });
      audio = made;
    }
    const player = audio;
    player.pause();
    let url = urls.get(id);
    if (!url) {
      set({ id, at: "loading" });
      // iOS only lets a sound start inside the tap, and this one isn't here
      // yet. Once the player has played anything, it may play what comes.
      player.src = SILENCE;
      void player.play()?.catch(() => undefined);
      const reply = await load(id);
      if (mine !== tap) return;
      if (!reply.ok) {
        if (reply.why === "gone") {
          set({ id: null, gone: [...state.gone, id] });
        } else if (reply.why === "not_found") {
          set({ id: null, missing: [...state.missing, id] });
        } else {
          set({ at: "trouble" });
        }
        return;
      }
      url = URL.createObjectURL(reply.value);
      urls.set(id, url);
    }
    player.src = url;
    try {
      await player.play();
      if (mine === tap) set({ id, at: "playing" });
    } catch (error) {
      if (mine !== tap) return;
      const isRefused =
        (error as { name?: string })?.name === "NotAllowedError";
      set({ id, at: isRefused ? "ready" : "trouble" });
    }
  }

  return {
    state: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    toggle(id) {
      const isOn = state.id === id && ["loading", "playing"].includes(state.at);
      if (isOn) stop();
      else void play(id);
    },
    stop,
    forget(id) {
      if (state.id === id) stop();
      const url = urls.get(id);
      if (!url) return;
      // The player would keep hold of it otherwise.
      if (audio?.src === url) empty(audio);
      URL.revokeObjectURL(url);
      urls.delete(id);
    },
    dispose() {
      stop();
      if (audio) empty(audio);
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    },
  };
}
