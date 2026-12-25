#!/usr/bin/env node
// Reads Hardpoint battle records downloaded from /admin's Hardpoint tab
// ("Download JSON") and prints the same summaries: battles and your win rate
// by pairing, commander, rank, mode and build, and how each card does in your
// decks, counting only records that play again to the end they claim. The
// records are the game's own (lib/hardpoint/telemetry/), loaded through jiti
// so this script shares their code instead of copying it.
//
//   node scripts/hardpoint-battles.mjs <battles.json> [options]
//
//   --build <x.y.z>   only that build's battles
//   --mine | --others only Gentry's own battles, or only everyone else's
//   --mode <mode>     only that mode: ranked, duel, practice, training or
//                     draft (the Scrapyard). Without it, every mode but the
//                     Scrapyard, whose drafted decks are never mixed in
//   --check           play every record again and list any that don't reach
//                     the end they claim (a bug in the engine or the record)
//   --replay <n>      print the moves of the n-th record (from 1), with the
//                     state after each turn
//   --json            print the summary as JSON instead of tables
//
// The file is untrusted (anyone can write a record): every record goes
// through parseRecord, and what doesn't parse is counted and skipped.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const jiti = createJiti(import.meta.url, { alias: { "@": ROOT } });
const load = (path) => jiti.import(join(ROOT, path));

const { parseRecord, RECORD_MODES } = await load(
  "lib/hardpoint/telemetry/record.ts"
);
const { checkRecord, replay } = await load("lib/hardpoint/telemetry/replay.ts");
const { decodeActions } = await load("lib/hardpoint/telemetry/codec.ts");
const { dedupeRecords, filterRecords, rate, summarizeBattles, verifyBattles } =
  await load("lib/hardpoint/telemetry/summary.ts");

function usage(message) {
  if (message) console.error(message);
  console.error(
    "usage: node scripts/hardpoint-battles.mjs <battles.json> [--build x.y.z] [--mode m] [--mine|--others] [--check] [--replay n] [--json]"
  );
  process.exit(1);
}

const args = process.argv.slice(2);
const file = args.find(
  (a, i) =>
    !a.startsWith("--") && !/^--(build|mode|replay)$/.test(args[i - 1] ?? "")
);
if (!file) usage();
const valueOf = (flag) => {
  const at = args.indexOf(flag);
  return at >= 0 ? args[at + 1] : undefined;
};
const build = valueOf("--build") ?? "all";
const mode = valueOf("--mode") ?? "all";
if (mode !== "all" && !RECORD_MODES.includes(mode)) usage(`no mode "${mode}"`);
const who = args.includes("--mine")
  ? "owner"
  : args.includes("--others")
    ? "others"
    : "all";

let raw;
try {
  raw = JSON.parse(readFileSync(file, "utf8"));
} catch (error) {
  usage(`can't read ${file}: ${error.message}`);
}
const list = Array.isArray(raw)
  ? raw
  : Array.isArray(raw?.records)
    ? raw.records
    : null;
if (!list) usage(`${file} isn't a list of records`);

const parsed = list.map(parseRecord);
// Each battle once: a copy sent again counts once.
const unique = dedupeRecords(parsed.filter((r) => r !== null));
const filter = { build, who, mode, you: "all" };
const records = filterRecords(unique.records, filter);
const drafted =
  mode === "all"
    ? filterRecords(unique.records, { ...filter, mode: "draft" }).length
    : 0;
const skipped = parsed.filter((r) => r === null).length;

const replayAt = valueOf("--replay");
if (replayAt !== undefined) {
  const record = records[Number(replayAt) - 1];
  if (!record) usage(`no record ${replayAt} (there are ${records.length})`);
  printReplay(record);
  process.exit(0);
}

// Every record is played again (no budget here, unlike the admin page);
// only those that reach the end they claim are counted, by the replay's
// own result.
const summary = summarizeBattles(
  verifyBattles(records, { budget: Infinity, maxChars: Infinity })
);
if (args.includes("--json")) {
  console.log(JSON.stringify({ skipped, drafted, ...summary }, null, 2));
} else {
  printSummary(summary);
}

if (args.includes("--check")) {
  const bad = records
    .map((record, i) => ({ i: i + 1, why: checkRecord(record), record }))
    .filter((r) => r.why !== null);
  console.log(
    `\nReplay check: ${records.length - bad.length} of ${records.length} play to the end they claim.`
  );
  for (const { i, why, record } of bad) {
    console.log(
      `  #${i} ${record.build} ${record.mode} ${record.you} v ${record.foe} (${record.commander}), device claims ok: ${record.ok}: ${why}`
    );
  }
}

function pad(text, width, right = false) {
  const s = String(text);
  if (s.length >= width) return s;
  return right
    ? " ".repeat(width - s.length) + s
    : s + " ".repeat(width - s.length);
}

function table(title, rows) {
  console.log(`\n${title}`);
  if (rows.length === 0) return console.log("  (none)");
  for (const row of rows) {
    console.log(
      `  ${pad(row.key, 26)} ${pad(row.games, 6, true)} games  ${pad(rate(row.wins, row.games), 5, true)} yours`
    );
  }
}

function printSummary(s) {
  console.log(
    `${s.games} battles (${skipped} skipped as unreadable, ${unique.duplicates} copies left out), build ${build}, ${who === "all" ? "everyone" : who === "owner" ? "mine" : "others"}`
  );
  console.log(
    `Verified here: ${s.verified}, failed replay: ${s.failed}, unverified: ${s.unverified}. ` +
      `Device claims it replays: ${s.claimedOk}. Mine (claimed): ${s.owner}.`
  );
  console.log(
    `Of the verified: you win ${rate(s.wins, s.verified)} (you always move first). Given up: ${s.givenUp}. ` +
      `Average rounds: ${s.averageRounds === null ? "–" : s.averageRounds.toFixed(1)}.`
  );
  if (drafted > 0) {
    console.log(
      `Not counted here: ${drafted} from the Scrapyard (--mode draft).`
    );
  }
  table("By pairing (yours v theirs)", s.byPairing);
  table("By commander", s.byCommander);
  table("By your faction", s.byFaction);
  table("By rank (ranked, duels and the Scrapyard)", s.byRank);
  table("By mode", s.byMode);
  table("By build", s.byBuild);
  table("By your deck", s.byDeck);
  console.log("\nYour cards");
  console.log(
    `  ${pad("card", 16)} ${pad("decks", 6, true)} ${pad("wins", 5, true)} ${pad("plays", 6, true)} ${pad("kills", 6, true)}`
  );
  for (const c of s.cards) {
    console.log(
      `  ${pad(c.card, 16)} ${pad(c.decks, 6, true)} ${pad(rate(c.deckWins, c.decks), 5, true)} ${pad(c.plays, 6, true)} ${pad(c.kills, 6, true)}`
    );
  }
}

function sideLine(side) {
  const board = side.board
    .map((m) => (m ? `${m.unit}(${m.atk}/${m.hull})` : "·"))
    .join(" ");
  return `walker ${side.walker}/${side.walkerMax}, power ${side.power}/${side.maxPower}, hand ${side.hand.length}, deck ${side.deck.length} | ${board}`;
}

function printReplay(record) {
  console.log(
    `${record.build} ${record.mode} ${record.you} v ${record.foe} (${record.commander}), seed ${record.seed}, ${record.winner === "you" ? "you won" : record.givenUp ? "given up" : "you lost"} in round ${record.rounds}`
  );
  const actions = decodeActions(record.actions) ?? [];
  let n = 0;
  const result = replay(record, ({ before, action, after }) => {
    n += 1;
    const who = before.active === "player" ? "you" : "foe";
    console.log(
      `  ${pad(n, 4, true)} r${before.round} ${pad(who, 3)} ${JSON.stringify(action)}`
    );
    if (action.type === "end") {
      console.log(`         you: ${sideLine(after.sides.player)}`);
      console.log(`         foe: ${sideLine(after.sides.enemy)}`);
    }
  });
  console.log(
    `${result.played} of ${actions.length} moves played${result.error ? `; stopped: ${result.error}` : ""}.`
  );
  const why = checkRecord(record);
  console.log(
    why ? `Doesn't match its end: ${why}.` : "Matches the end it claims."
  );
}
