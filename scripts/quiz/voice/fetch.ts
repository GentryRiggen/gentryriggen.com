import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

// The voice model and what it needs, kept in ~/.cache/dunno-voice and never in
// this repository. Every file has to be the very one named here.
//
// Kokoro-82M v1.0, as onnx-community exported it with the length of each
// sound (Apache 2.0). misaki's dictionaries (Apache 2.0). phonemizer, which is
// eSpeak NG (GPL 3): only used here, to look up the odd word.

export const HOME = join(homedir(), ".cache/dunno-voice");

const KOKORO =
  "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX-timestamped/resolve/dd4401a9add81ac692d20e240d22ec9dda82cc29";
const PACKAGES = {
  phonemizer: {
    url: "https://registry.npmjs.org/phonemizer/-/phonemizer-1.2.1.tgz",
    sha256: "12f9f3582f8b5d557a0577180d83ff0458a4a5c15b2efb625ee71c3ebbee22e9",
    has: "dist/phonemizer.js",
  },
  misaki: {
    url: "https://files.pythonhosted.org/packages/1a/c7/fb01370a76585b46595a01b52f18e65c8ba6d7a313a05e5d9fff0a8e1c69/misaki-0.9.4.tar.gz",
    sha256: "3960fa3e6de179a90ee8e628446a4a4f6b8c730b6e3410999cf396189f4d9c40",
    has: "misaki/data/us_gold.json",
  },
};
const FILES: Record<string, string> = {
  "tokenizer.json":
    "77a02c8e164413299b4b4c403b14f8e0e1c1b727db4d46a09d6327b861060a34",
  "onnx/model.onnx":
    "651ea8291843a92276a4a003581a215cb07d15e47dde6fcfb1b768f9a1682054",
  "voices/af_heart.bin":
    "d583ccff3cdca2f7fae535cb998ac07e9fcb90f09737b9a41fa2734ec44a8f0b",
  "voices/af_bella.bin":
    "f69d836209b78eb8c66e75e3cda491e26ea838a3674257e9d4e5703cbaf55c8b",
  "voices/bf_emma.bin":
    "669fe0647f9dd04fcab92f1439a40eeb4c8b4ab1f82e4996fe3d918ce4a63b73",
  "voices/am_fenrir.bin":
    "c27989f741f7ee34d273a39d8a595cc0837d35f5ced9a29b7cc162614616df43",
  "voices/am_puck.bin":
    "fcf73c989033e9233e0b98713eca600c8c74dcc1614b37009d5450ff4a2274a0",
  "voices/am_michael.bin":
    "1d1f21dd8da39c30705cd4c75d039d265e9bc4a2a93ed09bc9e1b1225eb95ba1",
  "voices/bm_george.bin":
    "c4b235a4c1f2cd3b939fed08b899ce9385638b763f7b73a59616c4fc9bd6c9bc",
};

const sha256 = (bytes: Buffer) =>
  createHash("sha256").update(bytes).digest("hex");

function has(path: string, wanted?: string): boolean {
  try {
    const bytes = readFileSync(path);
    return wanted === undefined || sha256(bytes) === wanted;
  } catch {
    return false;
  }
}

async function download(url: string, wanted: string): Promise<Buffer> {
  console.log(`Getting ${url}`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const got = sha256(bytes);
  if (got !== wanted) throw new Error(`${url} isn't the right file: ${got}`);
  return bytes;
}

/** Everything `voices` (Kokoro's names) need. Quick when it is there. */
export async function fetchModel(voices: readonly string[]): Promise<void> {
  for (const [name, { url, sha256: wanted, has: file }] of Object.entries(
    PACKAGES
  )) {
    const folder = join(HOME, "packages", name);
    if (has(join(folder, file))) continue;
    mkdirSync(folder, { recursive: true });
    const archive = join(HOME, `${name}.tgz`);
    writeFileSync(archive, await download(url, wanted));
    execFileSync("/usr/bin/tar", [
      ...["xzf", archive, "-C", folder, "--strip-components", "1"],
    ]);
    rmSync(archive);
  }
  const needed = [
    "tokenizer.json",
    "onnx/model.onnx",
    ...voices.flatMap((one) => one.split("+")).map((v) => `voices/${v}.bin`),
  ];
  for (const name of needed) {
    const to = join(HOME, "model", name);
    const wanted = FILES[name];
    if (!wanted) throw new Error(`${name} isn't in fetch.ts yet: add its hash`);
    if (has(to, wanted)) continue;
    mkdirSync(dirname(to), { recursive: true });
    writeFileSync(to, await download(`${KOKORO}/${name}`, wanted));
  }
}
