import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { MODEL } from "../../../functions/quiz/model-files.mjs";
import { ownRequire } from "./own";

// The quiz's own Whisper, on this computer, to check what a clip says.

export const RATE = 16_000;

/** What a clip really sounds like, read back from the file. */
export function samplesOf(file: string, rate = RATE): Float32Array {
  const folder = mkdtempSync(join(tmpdir(), "dunno-listen-"));
  try {
    const wav = join(folder, "clip.wav");
    execFileSync("/usr/bin/afconvert", [
      ...["-f", "WAVE", "-d", `LEI16@${rate}`, "-c", "1", file, wav],
    ]);
    const bytes = readFileSync(wav);
    const at = bytes.indexOf("data") + 8;
    return Float32Array.from(
      { length: Math.floor((bytes.length - at) / 2) },
      (_, i) => bytes.readInt16LE(at + i * 2) / 32768
    );
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** The little of @huggingface/transformers that is used here. */
interface Transformers {
  env: { allowRemoteModels: boolean; localModelPath: string };
  pipeline(
    task: string,
    model: string,
    options: object
  ): Promise<
    (samples: Float32Array, options: object) => Promise<{ text: string }>
  >;
}

/** `threads`: how much of this computer it may have; all of it if not said. */
export async function listener(
  threads?: number
): Promise<(samples: Float32Array) => Promise<string>> {
  const model = [
    join(process.cwd(), "functions/quiz/model"),
    join(homedir(), ".cache/quiz-model", MODEL.commit),
  ].find((folder) => existsSync(join(folder, "tokenizer.json")));
  if (!model) {
    throw new Error("No Whisper: node functions/quiz/fetch-model.mjs first");
  }
  const { env, pipeline } = ownRequire(
    "@huggingface/transformers"
  ) as Transformers;
  env.allowRemoteModels = false;
  env.localModelPath = dirname(model);
  const listen = await pipeline(
    "automatic-speech-recognition",
    basename(model),
    {
      ...{ device: "cpu", dtype: "q8", local_files_only: true },
      session_options: threads
        ? { intraOpNumThreads: threads, interOpNumThreads: 1 }
        : {},
    }
  );
  return async (samples) => {
    const heard = await listen(samples, {
      language: "en",
      task: "transcribe",
      do_sample: false,
      num_beams: 1,
    });
    return heard.text.trim();
  };
}
