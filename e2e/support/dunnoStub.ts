import type { Page, Route } from "@playwright/test";
import type { AskView, RoundView } from "../../lib/quiz/api";
import { changed, type Wish } from "../../lib/quiz/boat/changed";
import type { KidBoat } from "../../lib/quiz/boat/view";
import type { SkillId } from "../../lib/quiz/types";
import { LOCAL_PORT } from "../../lib/quiz/localPort";
import type { SetInvite } from "../../lib/quiz/sets";

/**
 * A stand-in for the quiz's function, voice and microphone, so /dunno can be
 * played in a browser with no network, no sound and no real microphone. The
 * two children are made up.
 */

export const KIDS = [
  { id: "robin", name: "Robin", color: "orange" },
  { id: "sky", name: "Sky", color: "blue" },
];

export const CODE = "246810";

const SPOKEN: AskView = {
  say: "",
  isReadAloud: false,
  isTap: false,
};

export const ASKS = {
  dog: {
    ...SPOKEN,
    say: "Why did the dog bark?",
    otherWay: "What do you think got the dog so excited?",
    passage:
      "Sam hid the bone. Then it rained. The mud washed away. Sam's dog ran over and barked.",
  },
  knight: {
    ...SPOKEN,
    say: "How do you think the knight is feeling? What tells you?",
    otherWay: "What is going on inside the knight's head?",
    passage:
      "The knight stood at one end of the high bridge. He looked down and took a step back. He tied his boot again. Then he asked his horse if it would like to go first.",
  },
  seats: {
    ...SPOKEN,
    say: "A tiny plane has 10 seats. 7 bugs get on and sit down. How many seats are still empty?",
    otherWay: "10 seats, and 7 bugs sitting. How many more bugs could sit?",
    picture: { kind: "tenFrame", filled: 7 },
  },
  huge: {
    ...SPOKEN,
    isTap: true,
    say: "The whale was enormous. It was as long as two buses! What does enormous mean?",
    otherWay: "If something is enormous, what is it like?",
    choices: ["very wet", "very old", "very big", "very slow"].map(
      (label, i) => ({ id: String(i), label })
    ),
  },
  robot: {
    ...SPOKEN,
    isTap: true,
    say: "What does the robot do right after he mops the deck?",
    otherWay: "When the mopping is done, what comes next?",
    passage:
      "Bolt is a ship's robot. First he feeds the cat. Next he mops the deck. Then he plugs himself in. He hums until he falls asleep.",
    choices: [
      "He plugs himself in.",
      "He mops it again.",
      "He feeds the cat.",
      "He steers the ship.",
    ].map((label, i) => ({ id: String(i), label })),
  },
  ship: {
    ...SPOKEN,
    isTap: true,
    quietChoices: true,
    say: "Look hard at these words. Which one says ship?",
    otherWay: "Find the word ship. Only one of them says it.",
    choices: ["sip", "ship", "shop", "chip"].map((label, i) => ({
      id: String(i),
      label,
    })),
  },
  clocks: {
    ...SPOKEN,
    isTap: true,
    say: "The ship sails at 3 o'clock. Which clock shows that?",
    otherWay: "Find the clock that says 3 o'clock.",
    choices: [
      [9, 0],
      [12, 15],
      [4, 0],
      [3, 0],
    ].map(([hour, minute], i) => ({
      id: String(i),
      picture: { kind: "clock", hour, minute },
    })),
  },
  /** A grown-up's own: nothing to read, and no lesson. */
  light: {
    ...SPOKEN,
    say: "Why does a lighthouse have to be so tall?",
    otherWay: "What good is it to put the light up so high?",
  },
  keeper: {
    ...SPOKEN,
    isTap: true,
    say: "Who kept the light burning all night long?",
    otherWay: "Whose job was it to look after the light?",
    choices: ["a keeper", "a baker", "a pilot"].map((label, i) => ({
      id: String(i),
      label,
    })),
  },
  readBack: {
    ...SPOKEN,
    isReadAloud: true,
    say: "Listen to this bit. Then read it back to me.",
    passage: "My pet bug is Zip.",
  },
} satisfies Record<string, AskView>;

export function view(change: Partial<RoundView> = {}): RoundView {
  const ask = change.ask === undefined ? ASKS.dog : change.ask;
  return {
    id: "round-1",
    status: "open",
    total: 8,
    index: 0,
    turn: 0,
    ask,
    readPassageToThem: false,
    canType: ask !== null && !ask.isTap && !ask.isReadAloud,
    offerTyping: false,
    ...change,
  };
}

export interface Sent {
  clientId: string;
  turn: number;
  wording: string;
  thinkMs: string | null;
  type: string;
  body: Buffer | null;
}

export interface Stub {
  round: RoundView | null;
  /** What their grown-up wrote. Gone when a new round is started. */
  cheer: string | null;
  /** null: the function is an older one, and knows of no boat. */
  boat: KidBoat | null;
  /** What a grown-up has made. null: an older function, which has none. */
  sets: SetInvite[] | null;
  /** Each round begun, by its set. null: an ordinary one. */
  begun: (string | null)[];
  /** What each answer brings next, in order. */
  next: RoundView[];
  sent: Sent[];
  isOffline: boolean;
  /** Holds answers back, to look at the screen meanwhile. */
  isSlow: boolean;
  /** Every recording is turned down, with this. */
  refusesClips: string | null;
  others: string[];
  /** Which ink each child has picked, as "robin purple". */
  inks: string[];
  /** What each child has asked of a room, as "robin wake science". */
  wishes: string[];
}

interface Outside {
  /** Milliseconds, or null: refused. Infinity: never opens. */
  micOpensIn?: number | null;
  speechMs?: number;
  /** Dunno's own voice, which takes as long as it takes to speak. */
  hasClips?: boolean;
  /** They have picked their ink before. */
  hasInk?: boolean;
}

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
};

export async function stubDunno(
  page: Page,
  {
    round = null,
    cheer = null,
    boat = null,
    sets = null,
    isPaired = true,
    ...outside
  }: {
    round?: RoundView | null;
    cheer?: string | null;
    boat?: KidBoat | null;
    sets?: SetInvite[] | null;
    isPaired?: boolean;
  } & Outside = {}
): Promise<Stub> {
  const stub: Stub = {
    round,
    cheer,
    boat,
    sets,
    begun: [],
    next: [],
    sent: [],
    isOffline: false,
    isSlow: false,
    refusesClips: null,
    others: [],
    inks: [],
    wishes: [],
  };

  await page.addInitScript(
    ({ key, inks, micOpensIn, speechMs }) => {
      if (key) localStorage.setItem("quiz:device:v1", key);
      if (inks && !localStorage.getItem("quiz:inks:v1")) {
        localStorage.setItem("quiz:inks:v1", inks);
      }

      // The microphone: beeps over a hiss. Everything after it is real.
      // (Chrome's own pretend microphone hangs on some Macs.)
      const w = window as unknown as {
        __said: string[];
        __micsOpen: () => number;
        /** How long each line takes: a test may change it. */
        __speechMs: number;
      };
      w.__speechMs = speechMs;
      const tracks: MediaStreamTrack[] = [];
      w.__micsOpen = () =>
        tracks.filter(({ readyState }) => readyState === "live").length;
      navigator.mediaDevices.getUserMedia = async () => {
        if (micOpensIn === null) {
          throw new DOMException("No", "NotAllowedError");
        }
        await new Promise((done) => {
          if (micOpensIn < 1e6) setTimeout(done, micOpensIn);
        });
        const context = new AudioContext();
        await context.resume();
        const out = context.createMediaStreamDestination();
        const tone = context.createOscillator();
        const gain = context.createGain();
        // Up and down, as somebody talking is.
        const talk = [0.3, 0.1, 0.2, 0.03, 0.26, 0.012, 0.16, 0.05];
        let at = 0;
        gain.gain.value = talk[0];
        setInterval(() => {
          at += 1;
          gain.gain.value = talk[at % talk.length];
        }, 110);
        tone.connect(gain).connect(out);
        tone.start();
        tracks.push(...out.stream.getTracks());
        return out.stream;
      };

      // The voice: silent and quick, and it keeps what it said.
      w.__said = [];
      let timer: ReturnType<typeof setTimeout> | undefined;
      const voice = {
        speaking: false,
        pending: false,
        paused: false,
        getVoices: () => [
          { name: "Samantha", lang: "en-US", localService: true },
        ],
        resume: () => {},
        cancel: () => {
          clearTimeout(timer);
          voice.speaking = false;
        },
        speak: (line: SpeechSynthesisUtterance) => {
          w.__said.push(line.text);
          voice.speaking = true;
          setTimeout(
            () => line.onstart?.(new Event("start") as SpeechSynthesisEvent),
            5
          );
          timer = setTimeout(() => {
            voice.speaking = false;
            line.onend?.(new Event("end") as SpeechSynthesisEvent);
          }, w.__speechMs);
        },
      };
      Object.defineProperty(window, "speechSynthesis", { value: voice });
      // The browser's own line takes no made-up voice.
      Object.defineProperty(window, "SpeechSynthesisUtterance", {
        value: class {
          constructor(readonly text: string) {}
        },
      });
    },
    {
      key: isPaired ? "family.device-key" : null,
      inks:
        (outside.hasInk ?? true)
          ? JSON.stringify(
              Object.fromEntries(
                KIDS.map(({ id, color }) => [id, { color, isSent: true }])
              )
            )
          : null,
      micOpensIn: outside.micOpensIn === undefined ? 40 : outside.micOpensIn,
      speechMs: outside.speechMs ?? 60,
    }
  );

  // Without them every line goes to the stand-in, which is quick.
  if (!outside.hasClips) {
    await page.route("**/dunno-voice/**", (route) => route.abort());
  }

  // Nothing but the site itself may be asked for anything.
  await page.route(
    (url) => !/^(localhost|127\.0\.0\.1)$/.test(url.hostname),
    (route) => {
      stub.others.push(route.request().url());
      return route.abort();
    }
  );
  await page.route(
    `http://127.0.0.1:${LOCAL_PORT}/**`,
    async (route: Route) => {
      const request = route.request();
      if (stub.isOffline) return route.abort("internetdisconnected");
      if (request.method() === "OPTIONS") {
        return route.fulfill({ status: 204, headers: CORS });
      }
      const url = new URL(request.url());
      const call = `${request.method()} ${url.pathname}`;
      const reply = (json: object, status = 200) =>
        route.fulfill({ status, headers: CORS, json });

      if (call === "POST /pair") {
        const { code } = request.postDataJSON() as { code: string };
        return code === CODE
          ? reply({ deviceKey: "family.device-key" })
          : reply({ error: "wrong_code" }, 400);
      }
      if (!request.headers().authorization) {
        return reply({ error: "sign_in" }, 401);
      }
      if (call === "GET /warm") return reply({});
      if (call === "GET /kids") return reply({ kids: KIDS });
      if (/^GET \/kids\/\w+\/round$/.test(call)) {
        const cheer = stub.cheer === null ? null : { text: stub.cheer };
        const sets = stub.sets ?? undefined;
        return reply({ round: stub.round, cheer, sets });
      }
      if (/^GET \/kids\/\w+\/boat$/.test(call) && stub.boat) {
        return reply(stub.boat);
      }
      const [, inked] = /^POST \/kids\/(\w+)\/color$/.exec(call) ?? [];
      if (inked) {
        const { color } = request.postDataJSON() as { color: string };
        stub.inks.push(`${inked} ${color}`);
        return reply({});
      }
      const wished = /^POST \/kids\/(\w+)\/(wake|ask)$/.exec(call);
      if (wished && stub.boat) {
        const { skill } = request.postDataJSON() as { skill: SkillId };
        const [, kid, wish] = wished;
        stub.wishes.push(`${kid} ${wish} ${skill}`);
        stub.boat = changed(stub.boat, wish as Wish, skill);
        return reply({});
      }
      if (/^POST \/kids\/\w+\/round$/.test(call)) {
        const { set = null } = (request.postDataJSON() ?? {}) as {
          set?: string;
        };
        stub.begun.push(set);
        stub.round = stub.next.shift() ?? view();
        stub.cheer = null;
        return reply({ round: stub.round });
      }
      if (/^POST \/rounds\/[\w-]+\/answers$/.test(call)) {
        const get = (name: string) => url.searchParams.get(name);
        const clientId = get("clientId") ?? "";
        const isRepeat = stub.sent.some((sent) => sent.clientId === clientId);
        stub.sent.push({
          clientId,
          turn: Number(get("turn")),
          wording: get("wording") ?? "",
          thinkMs: get("thinkMs"),
          type: request.headers()["content-type"] ?? "",
          body: request.postDataBuffer(),
        });
        while (stub.isSlow) await new Promise((done) => setTimeout(done, 50));
        if (
          stub.refusesClips &&
          request.headers()["content-type"] === "audio/wav"
        ) {
          return reply({ error: stub.refusesClips }, 400);
        }
        if (!isRepeat) stub.round = stub.next.shift() ?? stub.round;
        return reply({ round: stub.round });
      }
      return reply({ error: "not_found" }, 404);
    }
  );
  return stub;
}

export const said = (page: Page) =>
  page.evaluate(() => (window as unknown as { __said: string[] }).__said);

export const micsOpen = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as { __micsOpen: () => number }).__micsOpen()
  );

export const speakFor = (page: Page, ms: number) =>
  page.evaluate((time) => {
    (window as unknown as { __speechMs: number }).__speechMs = time;
  }, ms);
