#!/usr/bin/env node
// The nightly Hardpoint roll-up (0.83.0): reads each UTC day's battle records
// (hpBattles), plays every one again and writes that day's totals to
// hpStats/{day}, which /admin's Hardpoint tab adds up. The counting is the
// game's own code (lib/hardpoint/telemetry/rollup.ts and totals.ts), loaded
// through jiti. Run nightly by .github/workflows/hardpoint-rollup.yml.
//
//   FIRESTORE_TOKEN=<access token> node scripts/hardpoint-rollup.mjs [options]
//
//   --days <n>        today and the n-1 days before it (default 3; at most 400)
//   --day <YYYY-MM-DD> just that day
//   --dry-run         read and count, print, write nothing
//
// Locally (as the project owner):
//   FIRESTORE_TOKEN=$(gcloud auth print-access-token) \
//   FIRESTORE_USER_PROJECT=gentryriggen node scripts/hardpoint-rollup.mjs --dry-run
//
// Records are anyone's writes: every one goes through parseRecord, each
// battle counts once, and only those that play again to the end they claim
// are counted. Nothing from a record is printed beyond counts. A day that
// fails is reported and the rest go on; the run then exits 1.

import { randomUUID } from "node:crypto";
import { appendFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const jiti = createJiti(import.meta.url, { alias: { "@": ROOT } });
const load = (path) => jiti.import(join(ROOT, path));

const { parseRecord } = await load("lib/hardpoint/telemetry/record.ts");
const { MAX_RECORDS_PER_DAY, STATS_COLLECTION, rollupDay } = await load(
  "lib/hardpoint/telemetry/rollup.ts"
);
const { fromRestFields, toRestFields } = await load(
  "lib/hardpoint/telemetry/restFields.ts"
);
const { HARDPOINT_VERSION } = await load("lib/hardpoint/version.ts");
const { firebaseConfig } = await load("lib/firebase/config.ts");

const PROJECT = firebaseConfig.projectId;
const DOCS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const PAGE = 1000;
const MAX_DAYS = 400;
/** How long one day may spend replaying; the rest of it counts as capped. */
const REPLAY_MS_PER_DAY = 4 * 60_000;

function fail(message) {
  console.error(message);
  process.exit(1);
}

const args = process.argv.slice(2);
const valueOf = (flag) => {
  const at = args.indexOf(flag);
  return at >= 0 ? args[at + 1] : undefined;
};
const isDry = args.includes("--dry-run");
const token = process.env.FIRESTORE_TOKEN;
if (!token) fail("FIRESTORE_TOKEN isn't set (an OAuth access token).");

const DAY_MS = 86_400_000;
const today = new Date().toISOString().slice(0, 10);
let days;
const one = valueOf("--day");
if (one !== undefined) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(one) || one > today) {
    fail(`--day must be a UTC day up to today, YYYY-MM-DD (got ${one})`);
  }
  days = [one];
} else {
  const raw = valueOf("--days") ?? "3";
  const n = Number(raw);
  if (!/^\d+$/.test(raw) || n < 1 || n > MAX_DAYS) {
    fail(`--days must be a whole number from 1 to ${MAX_DAYS} (got ${raw})`);
  }
  const now = Date.now();
  days = Array.from({ length: n }, (_, i) =>
    new Date(now - i * DAY_MS).toISOString().slice(0, 10)
  ).reverse();
}

const headers = {
  Authorization: `Bearer ${token}`,
  "Content-Type": "application/json",
  // A person's own token (gcloud) needs a project to bill; the job's
  // service account doesn't, and isn't allowed to name one.
  ...(process.env.FIRESTORE_USER_PROJECT
    ? { "x-goog-user-project": process.env.FIRESTORE_USER_PROJECT }
    : {}),
};

/** fetch with a timeout, tried again on a network error, 429 or 5xx. */
async function call(url, init) {
  for (let attempt = 1; ; attempt += 1) {
    let response;
    try {
      response = await fetch(url, {
        ...init,
        headers,
        signal: AbortSignal.timeout(60_000),
      });
    } catch (error) {
      if (attempt >= 4) throw error;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
      continue;
    }
    if (response.ok) return response.json();
    const retry = response.status === 429 || response.status >= 500;
    if (!retry || attempt >= 4) {
      const body = (await response.text()).slice(0, 300);
      throw new Error(`${init.method} ${response.status}: ${body}`);
    }
    await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
  }
}

/**
 * The hpBattles docs of `day` in document-name order from `from` (a name,
 * inclusive) to `to` (exclusive), at most `max`, as plain data.
 */
async function readRange(day, { from, to, max }) {
  const docs = [];
  let after = null;
  while (docs.length < max) {
    const structuredQuery = {
      from: [{ collectionId: "hpBattles" }],
      where: {
        fieldFilter: {
          field: { fieldPath: "day" },
          op: "EQUAL",
          value: { stringValue: day },
        },
      },
      orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }],
      limit: Math.min(PAGE, max - docs.length),
      ...(after
        ? { startAt: { values: [{ referenceValue: after }], before: false } }
        : from
          ? { startAt: { values: [{ referenceValue: from }], before: true } }
          : {}),
      ...(to
        ? { endAt: { values: [{ referenceValue: to }], before: true } }
        : {}),
    };
    const rows = await call(`${DOCS}:runQuery`, {
      method: "POST",
      body: JSON.stringify({ structuredQuery }),
    });
    const found = Array.isArray(rows)
      ? rows.map((row) => row?.document).filter(Boolean)
      : [];
    for (const doc of found) docs.push(fromRestFields(doc.fields));
    if (found.length < structuredQuery.limit) break;
    after = found[found.length - 1].name;
  }
  return docs;
}

/**
 * Every hpBattles doc of `day`, up to the cap. Ids are the writer's choice,
 * so the read starts at a random id and wraps round: a flood can't choose
 * which records a capped day leaves out.
 */
async function readDay(day) {
  const pivot = `projects/${PROJECT}/databases/(default)/documents/hpBattles/${randomUUID()}`;
  const max = MAX_RECORDS_PER_DAY + 1;
  const docs = await readRange(day, { from: pivot, max });
  if (docs.length < max) {
    docs.push(...(await readRange(day, { to: pivot, max: max - docs.length })));
  }
  const capped = docs.length > MAX_RECORDS_PER_DAY;
  return { docs: docs.slice(0, MAX_RECORDS_PER_DAY), capped };
}

async function writeDay(day, fields) {
  await call(`${DOCS}/${STATS_COLLECTION}/${day}`, {
    method: "PATCH",
    body: JSON.stringify({ fields: toRestFields(fields) }),
  });
}

const lines = [];
let failures = 0;
for (const day of days) {
  const started = Date.now();
  try {
    const { docs, capped } = await readDay(day);
    const parsed = docs.map(parseRecord);
    const records = parsed.filter((r) => r !== null);
    const { doc, totals, builds } = rollupDay(
      day,
      records,
      {
        records: docs.length,
        skipped: parsed.length - records.length,
        capped,
        by: HARDPOINT_VERSION,
      },
      { deadline: Date.now() + REPLAY_MS_PER_DAY }
    );
    if (!isDry) await writeDay(day, doc);
    const line = `${day}: ${docs.length} records${doc.capped ? " (capped)" : ""}, ${doc.skipped} unreadable, ${doc.duplicates} duplicates, ${totals.verified} verified, ${totals.failed} failed, ${totals.tooLong + totals.budget} not replayed, ${builds} builds, ${doc.cells.length} chars, ${Date.now() - started} ms${isDry ? " (dry run, not written)" : ""}`;
    console.log(line);
    lines.push(line);
  } catch (error) {
    // One bad day never stops the others; the job still fails at the end.
    failures += 1;
    const line = `${day}: failed: ${String(error?.message ?? error).slice(0, 300)}`;
    console.error(line);
    lines.push(line);
  }
}

if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    `### Hardpoint roll-up\n\n${lines.map((l) => `- ${l}`).join("\n")}\n`
  );
}

if (failures > 0) process.exit(1);
