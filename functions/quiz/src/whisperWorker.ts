import { basename, dirname } from "node:path";
import { env, pipeline } from "@huggingface/transformers";
import type { FromWorker } from "./whisper";

// Whisper, in a process of its own. onnxruntime-node holds its thread while it
// works, which would stop the web server and every timer. A worker thread won't
// do: stopping one while it works brings the whole process down.

const RATE = 16_000;
/** What Whisper hears at once. Longer clips are heard in pieces that overlap. */
const WINDOW_SECONDS = 30;
const OVERLAP_SECONDS = 5;

/**
 * The most it may write for a piece: twice what the fastest reader says, so
 * only a loop is ever cut short.
 */
const mostTokens = (seconds: number) =>
  20 + Math.ceil(Math.min(seconds, WINDOW_SECONDS) * 10);

const [, , model, threads] = process.argv;
const say = (message: FromWorker) => process.send!(message);
// The web server is gone, so nobody is listening.
process.on("disconnect", () => process.exit());

// Its files came with the function. It never fetches one.
env.allowRemoteModels = false;
env.useFSCache = false;
env.localModelPath = dirname(model);

async function load() {
  const listen = await pipeline(
    "automatic-speech-recognition",
    basename(model),
    {
      device: "cpu",
      dtype: "q8",
      local_files_only: true,
      session_options: {
        intraOpNumThreads: Number(threads),
        interOpNumThreads: 1,
      },
    }
  );
  process.on("message", async (samples: Float32Array) => {
    try {
      const seconds = samples.length / RATE;
      // Greedy, and told nothing about what may have been said.
      const heard = await listen(samples, {
        // Or it may take a mumble for another language.
        language: "en",
        task: "transcribe",
        do_sample: false,
        num_beams: 1,
        max_new_tokens: mostTokens(seconds),
        ...(seconds > WINDOW_SECONDS && {
          chunk_length_s: WINDOW_SECONDS,
          stride_length_s: OVERLAP_SECONDS,
        }),
      });
      say({ is: "heard", words: (heard as { text: string }).text });
    } catch {
      say({ is: "failed" });
    }
  });
  say({ is: "ready" });
}

// If it can't, this ends, and whisper.ts sees that. Not a word of why goes
// further than that: 1 is all it says.
load().catch(() => process.exit(1));
