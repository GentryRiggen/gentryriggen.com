// Saves everything the quiz knows to a file on this computer, to look through:
//   node scripts/quiz/read.mjs                     every round and answer
//   node scripts/quiz/read.mjs --clip <answerId>   one recording
//
// It holds children's words. It goes to ~/.config/dunno and is never printed,
// because this repository, its logs and its pull requests are public.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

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
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const file = join(folder, name);
  writeFileSync(file, content, { mode: 0o600 });
  console.log(`Saved ${file}`);
}

const [flag, answerId] = process.argv.slice(2);
if (flag === "--clip") {
  if (!/^[\w-]+$/.test(answerId ?? "")) throw new Error("Which answer?");
  const sound = await get(`/parent/audio/${answerId}`);
  save(`${answerId}.wav`, Buffer.from(await sound.arrayBuffer()));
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
  save("results.json", JSON.stringify({ kids, questions, rounds }, null, 1));
  const answers = rounds.reduce((sum, { answers }) => sum + answers.length, 0);
  console.log(`${rounds.length} rounds, ${answers} answers`);
}
