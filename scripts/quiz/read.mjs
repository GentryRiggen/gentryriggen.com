// Saves everything the quiz knows to a file on this computer, to look through:
//   node scripts/quiz/read.mjs                     every round and answer
//   node scripts/quiz/read.mjs --clip <answerId>   one recording
//   node scripts/quiz/read.mjs --clips             and every recording not here yet
//
// report.mjs makes them readable.
//
// It holds children's words. It goes to ~/.config/dunno and is never printed,
// because this repository, its logs and its pull requests are public.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

const API = "https://us-central1-gentryriggen.cloudfunctions.net/quiz";
const folder = join(homedir(), ".config/dunno");
const key = readFileSync(join(folder, "reader-key"), "utf8").trim();

async function get(path) {
  const response = await fetch(API + path, {
    headers: { Authorization: `Bearer ${key}` },
  });
  if (!response.ok) {
    throw new Error(`${path.split("?")[0]}: ${response.status}`);
  }
  return response;
}
const json = async (path) => (await get(path)).json();

function save(name, content) {
  const file = join(folder, name);
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  writeFileSync(file, content, { mode: 0o600 });
  return file;
}

async function saveClip(answerId) {
  const name = `clips/${answerId}.wav`;
  if (existsSync(join(folder, name))) return false;
  const sound = await get(`/parent/audio/${answerId}`);
  save(name, Buffer.from(await sound.arrayBuffer()));
  return true;
}

const [flag, answerId] = process.argv.slice(2);
if (flag === "--clip") {
  if (!/^[\w-]+$/.test(answerId ?? "")) throw new Error("Which answer?");
  await saveClip(answerId);
  console.log(`Saved ${join(folder, "clips", `${answerId}.wav`)}`);
} else {
  const [{ kids }, { questions }, ...lists] = await Promise.all([
    json("/parent/kids"),
    json("/parent/questions"),
    ...["open", "waiting", "redo", "approved"].map((status) =>
      json(`/parent/rounds?status=${status}`)
    ),
  ]);
  const rounds = [];
  for (const { id } of lists.flatMap((list) => list.rounds)) {
    rounds.push((await json(`/parent/rounds/${id}`)).round);
  }
  rounds.sort((a, b) => a.createdAt - b.createdAt);
  const results = JSON.stringify({ kids, questions, rounds }, null, 1);
  console.log(`Saved ${save("results.json", results)}`);
  const answers = rounds.flatMap((round) => round.answers);
  console.log(`${rounds.length} rounds, ${answers.length} answers`);
  if (flag === "--clips") {
    let count = 0;
    for (const { id, clip } of answers) {
      if (clip === "here" && (await saveClip(id))) count += 1;
    }
    console.log(`${count} new recordings`);
  }
}
