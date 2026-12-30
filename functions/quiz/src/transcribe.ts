import { join } from "node:path";
import type { Services } from "@/lib/quiz/api";
import { HEAR_MS, LOAD_MS, MACHINE } from "./budget";
import { googleShort } from "./google";
import type { Transcriber } from "./hearing";
import { isSilent, samplesOf } from "./wav";
import { whisper } from "./whisper";

/**
 * Who turns speech into words: "whisper", inside this function, or
 * "google-short", which needs setting up first (google.ts). Change it here.
 */
export const TRANSCRIBER: Which = "whisper";

type Which = "whisper" | "google-short";
type Token = () => Promise<string>;

const TRANSCRIBERS: Record<Which, (token: Token) => Transcriber> = {
  whisper: () =>
    whisper({
      // Both are made by gcp-build. This file is inside dist/index.js by then.
      worker: join(__dirname, "whisperWorker.js"),
      model: join(__dirname, "../model"),
      threads: MACHINE.cpu,
      timeoutMs: HEAR_MS,
      loadMs: LOAD_MS,
    }),
  "google-short": (token) => googleShort({ token, timeoutMs: HEAR_MS }),
};

/** Doesn't send silence to be heard: Whisper makes up words for it. */
export function unlessSilent(
  transcriber: Transcriber
): Pick<Services, "transcribe" | "warm"> {
  return {
    warm: transcriber.warm,
    transcribe: async (wav) =>
      isSilent(samplesOf(wav)) ? "" : transcriber.transcribe(wav),
  };
}

export const hearing = (token: Token) =>
  unlessSilent(TRANSCRIBERS[TRANSCRIBER](token));
