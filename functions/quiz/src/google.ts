import { HearingError, type Transcriber } from "./hearing";
import { within } from "./within";

// Google Speech-to-Text v2 with the model "short", made for one short answer.
// Never one of the Chirp models: those are generative. It needs the
// speech.googleapis.com API turned on, and quiz-api needs roles/speech.client.
// Nothing here asks Google to keep the sound.

export const GOOGLE_MODEL = "short";
const PLACE = "projects/gentryriggen/locations/global/recognizers/_";
const GOOGLE_URL = `https://speech.googleapis.com/v2/${PLACE}:recognize`;

interface Recognized {
  results?: { alternatives?: { transcript?: string }[] }[];
}

export function googleShort(options: {
  token: () => Promise<string>;
  timeoutMs: number;
  /** A stand-in for Google, in tests. */
  url?: string;
}): Transcriber {
  return {
    warm: async () => {},
    async transcribe(wav) {
      const signal = AbortSignal.timeout(options.timeoutMs);
      let response: Response;
      let body: Recognized;
      try {
        const token = await within(options.timeoutMs, options.token());
        response = await fetch(options.url ?? GOOGLE_URL, {
          method: "POST",
          redirect: "error",
          signal,
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            // Only what it can't do without: no hints of what may be said.
            config: {
              model: GOOGLE_MODEL,
              languageCodes: ["en-US"],
              autoDecodingConfig: {},
            },
            content: wav.toString("base64"),
          }),
        });
        body = (await response.json()) as Recognized;
      } catch (error) {
        const isLate =
          signal.aborted ||
          (error instanceof Error && error.message === "late");
        // The original isn't kept: it can hold the request.
        throw new HearingError(isLate ? "late" : "network");
      }
      if (!response.ok) throw new HearingError(`http_${response.status}`);
      return (body.results ?? [])
        .map((result) => result.alternatives?.[0]?.transcript ?? "")
        .join(" ");
    },
  };
}
