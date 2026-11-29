/**
 * Drafts a ship's room file with a local Ollama model, and lets the shared
 * interior check judge it.
 *
 *   node scripts/shipwreck-draft-rooms.mjs <shipId> "<brief>" \
 *     [--rounds 4] [--model qwen3.8] [--out path] [--near x0,x1] [--think]
 *
 * The model gets the liner template API, the kit helpers, the Titanic's file
 * as the worked example, the ship's numbers and your brief. Each round the
 * draft is written, type-checked (just that file's import graph) and loaded
 * with jiti, and `validateInterior` runs over it; whatever is wrong goes
 * back to the model as the next turn. It stops when clean or out of rounds.
 * The draft is a starting point: Claude (or you) fixes the rest, see
 * lib/shipwreck/interior/README.md "Adding a ship's rooms".
 *
 * Local and free; needs Ollama running (http://localhost:11434, or
 * OLLAMA_HOST) with the model pulled. Not run in CI.
 */
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createJiti } from "jiti";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const INTERIOR_DIR = join(ROOT, "lib/shipwreck/interior");
const DEFAULT_MODEL = "qwen3.8";
const MAX_PROBLEMS = 40;

// --- Pure helpers (unit-tested in scripts/__tests__/shipwreckDraftRooms.test.ts) ---

/** Removes `<think>…</think>` blocks (and an unclosed one at the end). */
export function stripThink(text) {
  return text
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<think>[\s\S]*$/i, "")
    .trim();
}

/**
 * The code in a model reply: the longest fenced block (an unclosed last
 * fence counts, a reply cut off mid-file); with no fence, the whole reply if
 * it looks like a module, else null.
 */
export function extractCodeBlock(text) {
  const clean = stripThink(text);
  const blocks = [];
  const re = /```[a-zA-Z]*[ \t]*\r?\n([\s\S]*?)(?:```|$)/g;
  let m;
  while ((m = re.exec(clean)) !== null) {
    blocks.push(m[1]);
    if (m[0].length === 0) re.lastIndex += 1;
  }
  if (blocks.length > 0)
    return blocks.reduce((a, b) => (b.length > a.length ? b : a)).trim();
  return /\bexport\s+const\b/.test(clean) ? clean : null;
}

/**
 * Signatures and doc comments of a TypeScript file: every top-level
 * declaration kept, function bodies replaced by `{ … }`. Line-based, for
 * files formatted by Prettier (a function ends at a `}` in column 0).
 */
export function extractApi(source) {
  const out = [];
  const lines = source.split("\n");
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^(export )?function\b/.test(line)) {
      let j = i;
      while (!/\{\s*$/.test(lines[j])) {
        out.push(lines[j]);
        j += 1;
      }
      out.push(lines[j].replace(/\{\s*$/, "{ … }"));
      while (lines[j] !== "}") j += 1;
      i = j;
      continue;
    }
    out.push(line);
  }
  return out
    .join("\n")
    .replace(/^import [\s\S]*?from ".*";\n/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * A plain-words nudge for the error a weak model keeps repeating: a doorway
 * between two rooms that do not touch there (the kit throws on load, so the
 * checker never sees the rest).
 */
export function doorwayHint(problems) {
  const m = problems
    .map((p) => /doorway ([\w-]+)↔([\w-]+) at ([-\d.]+), ([-\d.]+)/.exec(p))
    .find(Boolean);
  if (!m) return "";
  return `\nHint: the doorway between "${m[1]}" and "${m[2]}" at (${m[3]}, ${m[4]}) fails because the two rooms do not share a wall there. Do not repeat that call. Change the geometry: make the rooms' outlines touch along the doorway (extend or move one of them so a wall of each covers x/y ${m[3]}, ${m[4]} for the full width), or move the doorway to where they do touch. Check the numbers: a room that ends at x = N cannot have a door at x < N.`;
}

/** Problems as a numbered list for the next turn (capped, de-duplicated). */
export function formatProblems(problems, cap = MAX_PROBLEMS) {
  const unique = [...new Set(problems)];
  const shown = unique.slice(0, cap).map((p, i) => `${i + 1}. ${p}`);
  if (unique.length > cap) shown.push(`…and ${unique.length - cap} more.`);
  return shown.join("\n");
}

/** `tsc --pretty false` output: the errors in `file`, one line each. */
export function tscErrorsFor(output, file) {
  const name = basename(file);
  return output
    .split("\n")
    .filter((l) => l.includes(name) && /error TS\d+/.test(l))
    .map((l) => l.replace(/^.*?(\(\d+,\d+\): error )/, "line $1"));
}

/** Parses argv (after the script name). */
export function parseArgs(argv) {
  const positional = [];
  const opts = {
    rounds: 4,
    model: DEFAULT_MODEL,
    out: null,
    near: [20, 100],
    think: false,
    ctx: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--rounds") opts.rounds = Number(argv[(i += 1)]);
    else if (a === "--model") opts.model = argv[(i += 1)];
    else if (a === "--out") opts.out = argv[(i += 1)];
    else if (a === "--near") opts.near = argv[(i += 1)].split(",").map(Number);
    else if (a === "--ctx") opts.ctx = Number(argv[(i += 1)]);
    else if (a === "--think") opts.think = true;
    else if (a.startsWith("--")) throw new Error(`unknown option ${a}`);
    else positional.push(a);
  }
  if (!Number.isInteger(opts.rounds) || opts.rounds < 1)
    throw new Error("--rounds must be a whole number, 1 or more");
  if (opts.near.length !== 2 || opts.near.some((n) => !Number.isFinite(n)))
    throw new Error("--near wants two numbers: x0,x1");
  return { shipId: positional[0], brief: positional[1], opts };
}

// --- The prompt ------------------------------------------------------------------

const f1 = (n) => (Math.round(n * 10) / 10).toString();
const boxRange = (b) =>
  `x ${f1(b.min[0])}..${f1(b.max[0])}, y ${f1(b.min[1])}..${f1(b.max[1])}`;
const polyRange = (poly) => {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  return `x ${f1(Math.min(...xs))}..${f1(Math.max(...xs))}, y ${f1(Math.min(...ys))}..${f1(Math.max(...ys))}`;
};

/** The ship's numbers as compact text, from the spec and her deck map. */
export function shipNumbers({ spec, deckMap, hull, hullHalfBreadth, near }) {
  const [x0, x1] = near;
  const lines = [];
  lines.push(
    `Ship ${spec.id} (${spec.name}): beam ${f1(spec.beam)} m, length between perpendiculars ${f1(spec.lbp)} m. x is forward (bow about +${f1(spec.lbp / 2)}), y is to port (starboard is negative), metres from midships.`
  );
  lines.push(
    `Decks (name: height of the deck over the keel; a room's floor is that plus a small sheer): ${spec.decks.map((d) => `${d.name} ${d.z}`).join(", ")}.`
  );
  lines.push(
    `Hull half-breadth (the most |y| a room may reach, minus 0.3 m) on B, C, D and E decks by x:`
  );
  for (const name of ["B", "C", "D", "E"]) {
    const deck = spec.decks.find((d) => d.name === name);
    if (!deck) continue;
    const xs = [];
    for (let x = Math.ceil(x0 / 10) * 10; x <= x1; x += 10) xs.push(x);
    lines.push(
      `  ${name}: ${xs.map((x) => `x${x} ${f1(hullHalfBreadth(hull, x, deck.z + 1))}`).join(", ")}`
    );
  }
  lines.push("Watertight compartments (id: x from..to):");
  lines.push(
    "  " +
      spec.compartments
        .filter((c) => c.toX >= x0 && c.fromX <= x1)
        .map((c) => `${c.id} ${f1(c.fromX)}..${f1(c.toX)}`)
        .join(", ")
  );
  lines.push("Her open-deck walk areas (id, deck, extent):");
  for (const a of deckMap.areas)
    lines.push(`  ${a.id} on ${a.deck}: ${polyRange(a.outline)}`);
  const hits = (b) => b.max[0] >= x0 && b.min[0] <= x1;
  lines.push(
    `Houses and hatches (blockers) near x ${x0}..${x1}, nothing of your rooms may collide with deck-level ones:`
  );
  for (const b of deckMap.blockers)
    if (b.kind === "box" && hits(b))
      lines.push(`  box on ${b.area}: ${boxRange(b)}`);
  lines.push(
    'Her deck stairs and doors (id: from area x,y -> to area x,y); a deck door of yours (kind "door") starts at one of these open-deck areas:'
  );
  for (const s of deckMap.stairs)
    if (
      (s.from.at[0] >= x0 && s.from.at[0] <= x1) ||
      (s.to.at[0] >= x0 && s.to.at[0] <= x1)
    )
      lines.push(
        `  ${s.id}: ${s.from.area} ${f1(s.from.at[0])},${f1(s.from.at[1])} -> ${s.to.area} ${f1(s.to.at[0])},${f1(s.to.at[1])}`
      );
  return lines.join("\n");
}

const RULES = (shipId, exportName) => `OUTPUT RULES (strict):
- Reply with ONE fenced \`\`\`ts block holding the whole file and nothing else. No prose before or after.
- One TypeScript module that exports \`${exportName}: InteriorMap\` (ship: "${shipId}").
- Import only from "../liner", "../kit", "../types", "../../ships/${shipId}", "../../walk/types". The file lives in lib/shipwreck/interior/drafts/, so the Titanic's "./liner" is "../liner" here.
- Build every room with the liner helpers (createRoomBuilder, grandStaircase, cabinCorridor, liftPair, stairTower, ward) and kit shapes (corridor, cabin) exactly as the Titanic file does. Do not invent helpers, piece ids, finishes, lamp styles or room kinds: use only those in types.ts and liner.ts.
- Finish the way the Titanic file does: \`const rooms = b.build()\`, seams from \`b.seams\`, links (deck door + lift), shutDoors, furniture, entries, then the exported InteriorMap.
- Rooms are counter-clockwise rectangles; a seam (doorway) sits on an edge shared by both rooms at equal floor height. Keep every room inside the hull's half-breadth and clear of the deck houses listed. Every walkable room must be reachable from a deck door. Furniture goes inside its room, never in a doorway.
- A doorway (b.door / cabinCorridor's joinFrom / liftPair's landing) needs a wall of BOTH rooms to cover its whole width at that spot: before writing b.door(a, b, [x, y], w), check that room a and room b really touch there (their x or y ranges overlap by at least w) and that [x, y] is on the shared edge. Lengthen or move a room (a corridor's end, a bulkhead x) rather than guessing.
- Never put a room across a watertight compartment bulkhead unless the brief says so; a ward sits inside one compartment.
- Ceilings at least 2.3 m. A flight's \`step\` is computed by the builder (b.step / b.half), do not type the heights.`;

/** The first user turn: everything the model needs, in order. */
export function buildPrompt({
  shipId,
  brief,
  liner,
  kit,
  types,
  titanic,
  numbers,
}) {
  const exportName = `${shipId.toUpperCase()}_INTERIOR`;
  return `You write the rooms of a ship you can walk around in a game. The geometry is checked by a program afterwards, so be careful with coordinates: use round numbers, keep rooms as simple rectangles, and copy the Titanic's patterns.

${RULES(shipId, exportName)}

=== liner.ts: the templates you build with (signatures and docs) ===
${liner}

=== kit.ts: shapes and furniture footprints ===
${kit}

=== types.ts: the data you produce ===
${types}

=== titanic.ts: a complete worked example (the Titanic's rooms) ===
${titanic}

=== The ship you are drafting ===
${numbers}

=== The brief ===
${brief}

Now write ${shipId}'s file following the OUTPUT RULES. One \`\`\`ts block only.`;
}

// --- Running a round --------------------------------------------------------------

function run(cmd, args) {
  return new Promise((done) => {
    const child = spawn(cmd, args, { cwd: ROOT });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    child.on("close", () => done(out));
  });
}

/** Type-checks only the draft and what it imports. */
async function typeCheck(file) {
  const cfg = join(dirname(file), ".draft-tsconfig.json");
  writeFileSync(
    cfg,
    JSON.stringify({
      extends: "../../../../tsconfig.json",
      compilerOptions: { incremental: false, noEmit: true },
      include: [basename(file)],
    })
  );
  const out = await run(join(ROOT, "node_modules/.bin/tsc"), [
    "-p",
    cfg,
    "--pretty",
    "false",
  ]);
  return tscErrorsFor(out, file);
}

async function ollama(host, path, body) {
  const res = await fetch(`${host}${path}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(45 * 60 * 1000),
  });
  if (!res.ok)
    throw new Error(`Ollama ${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

/**
 * One chat turn. Streamed (NDJSON) and joined: a long prompt on a big model
 * takes minutes to the first byte, and a non-streamed request dies on
 * Node's 5 minute headers timeout ("fetch failed").
 */
async function chat(host, body) {
  const res = await fetch(`${host}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...body, stream: true }),
    signal: AbortSignal.timeout(45 * 60 * 1000),
  });
  if (!res.ok || !res.body)
    throw new Error(`Ollama /api/chat: ${res.status} ${await res.text()}`);
  const decoder = new TextDecoder();
  let buffer = "";
  let content = "";
  let last = {};
  const take = (line) => {
    if (!line.trim()) return;
    const part = JSON.parse(line);
    if (part.error) throw new Error(`Ollama: ${part.error}`);
    content += part.message?.content ?? "";
    if (part.done) last = part;
  };
  for await (const chunk of res.body) {
    buffer += decoder.decode(chunk, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    lines.forEach(take);
  }
  take(buffer);
  return { ...last, message: { content } };
}

async function checkOllama(host, model) {
  let tags;
  try {
    tags = await ollama(host, "/api/tags");
  } catch (e) {
    throw new Error(
      `Ollama is not reachable at ${host} (${e.message}). Start it (the app, or "ollama serve") and run this again.`
    );
  }
  const names = tags.models.map((m) => m.name);
  const ok = names.some((n) => n === model || n === `${model}:latest`);
  if (!ok)
    throw new Error(
      `Ollama has no model "${model}". Installed: ${names.join(", ") || "none"}. Pull it ("ollama pull ${model}") or pass --model.`
    );
}

async function main() {
  const { shipId, brief, opts } = parseArgs(process.argv.slice(2));
  if (!shipId || !brief) {
    console.error(
      'Usage: node scripts/shipwreck-draft-rooms.mjs <shipId> "<brief>" [--rounds 4] [--model qwen3.8] [--out path] [--near x0,x1] [--think]'
    );
    process.exit(2);
  }
  const host = process.env.OLLAMA_HOST?.startsWith("http")
    ? process.env.OLLAMA_HOST
    : "http://localhost:11434";
  await checkOllama(host, opts.model);

  const jiti = createJiti(import.meta.url, {
    moduleCache: false,
    fsCache: false,
  });
  const { getShip } = await jiti.import(
    join(ROOT, "lib/shipwreck/ships/index.ts")
  );
  const { SHIP_WALKS } = await jiti.import(
    join(ROOT, "lib/shipwreck/walk/registry.ts")
  );
  const { validateInterior } = await jiti.import(
    join(INTERIOR_DIR, "validate.ts")
  );
  const { buildHull, hullHalfBreadth } = await jiti.import(
    join(ROOT, "lib/shipwreck/sim/geometry.ts")
  );
  const spec = getShip(shipId);
  const deckMap = SHIP_WALKS[shipId]?.deck;
  if (!spec || !deckMap)
    throw new Error(`${shipId} has no spec or deck walk map (SHIP_WALKS).`);

  const read = (p) => readFileSync(join(INTERIOR_DIR, p), "utf8");
  const prompt = buildPrompt({
    shipId,
    brief,
    liner: extractApi(read("liner.ts")),
    kit: extractApi(read("kit.ts")),
    types: read("types.ts")
      .replace(/^import [\s\S]*?from ".*";\n/gm, "")
      .trim(),
    titanic: read("titanic.ts"),
    numbers: shipNumbers({
      spec,
      deckMap,
      hull: buildHull(spec),
      hullHalfBreadth,
      near: opts.near,
    }),
  });
  const estTokens = Math.ceil(prompt.length / 3);
  const numCtx =
    opts.ctx ??
    Math.min(
      131072,
      Math.max(32768, Math.ceil((estTokens + 20000) / 4096) * 4096)
    );
  console.log(
    `Prompt ${prompt.length} chars (about ${estTokens} tokens), num_ctx ${numCtx}, model ${opts.model}, up to ${opts.rounds} rounds.`
  );

  const out = resolve(
    ROOT,
    opts.out ?? `lib/shipwreck/interior/drafts/${shipId}.ts`
  );
  mkdirSync(dirname(out), { recursive: true });
  const exportName = `${shipId.toUpperCase()}_INTERIOR`;
  const messages = [{ role: "user", content: prompt }];
  const started = Date.now();
  let problems = ["No draft yet."];
  let rounds = 0;
  let previousCode = null;
  let temperature = 0.2;

  for (let round = 1; round <= opts.rounds; round += 1) {
    rounds = round;
    const t0 = Date.now();
    const reply = await chat(host, {
      model: opts.model,
      messages,
      think: opts.think,
      options: { num_ctx: numCtx, temperature, num_predict: 16384 },
    });
    const seconds = ((Date.now() - t0) / 1000).toFixed(0);
    const content = reply.message?.content ?? "";
    const code = extractCodeBlock(content);
    console.log(
      `Round ${round}: model replied in ${seconds}s (prompt ${reply.prompt_eval_count ?? "?"} tokens, reply ${reply.eval_count ?? "?"} tokens).`
    );
    if (!code) {
      problems = [
        "Your reply had no code block. Reply with ONE fenced ts block holding the whole file.",
      ];
      messages.splice(
        1,
        messages.length,
        { role: "assistant", content },
        {
          role: "user",
          content: formatProblems(problems),
        }
      );
      console.log("  no code block found.");
      continue;
    }
    const repeated = code === previousCode;
    previousCode = code;
    if (repeated) temperature = Math.min(0.9, temperature + 0.3);
    writeFileSync(out, `${code}\n`);

    const t1 = Date.now();
    const tsc = typeCheck(out);
    problems = [];
    let interior = null;
    try {
      const mod = await jiti.import(out);
      interior = mod[exportName];
      if (!interior) problems.push(`The file does not export ${exportName}.`);
    } catch (e) {
      problems.push(`Loading the file threw: ${e.message}`);
    }
    if (interior) problems.push(...validateInterior(shipId, interior, deckMap));
    const typeErrors = await tsc;
    problems.push(...typeErrors.map((e) => `TypeScript ${e}`));
    console.log(
      `  checked in ${((Date.now() - t1) / 1000).toFixed(0)}s: ${problems.length} problem(s)${typeErrors.length ? `, ${typeErrors.length} type error(s)` : ""}.`
    );
    if (problems.length === 0) break;
    messages.splice(
      1,
      messages.length,
      { role: "assistant", content: `\`\`\`ts\n${code}\n\`\`\`` },
      {
        role: "user",
        content: `The checker found these problems in your file:\n${formatProblems(problems)}${doorwayHint(problems)}${repeated ? "\nYour last reply was identical to the one before it, so the problem is still there: change the numbers." : ""}\n\nFix them and return the whole file again, in one \`\`\`ts block, nothing else. Keep what already works.`,
      }
    );
  }

  const total = ((Date.now() - started) / 1000).toFixed(0);
  console.log(
    `\n${problems.length === 0 ? "CLEAN" : "NOT CLEAN"}: ${rounds} round(s), ${total}s, draft at ${relative(ROOT, out)}`
  );
  if (problems.length > 0) {
    console.log(`Remaining problems (${problems.length}):`);
    console.log(formatProblems(problems));
  }
  process.exit(problems.length === 0 ? 0 : 1);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((e) => {
    console.error(`shipwreck-draft-rooms: ${e.message}`);
    process.exit(2);
  });
}
