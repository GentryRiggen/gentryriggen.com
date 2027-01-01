/**
 * Runs some of the game's own TypeScript in a muted Chrome, with the files in
 * public/ beside it: no dev server, no build.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";

const ROOT = new URL("../..", import.meta.url).pathname;
const require = createRequire(import.meta.url);
const ts = require("typescript");
const { chromium } = require("playwright");

const resolve = (from, to) => {
  const base = to.startsWith("@/")
    ? join(ROOT, to.slice(2))
    : join(dirname(from), to);
  for (const end of ["", ".ts", ".tsx", "/index.ts"])
    if (existsSync(base + end) && statSync(base + end).isFile())
      return base + end;
  throw new Error(`${to}, from ${from}`);
};

/** Everything `entry` needs, as one script that sets window.__it. */
function bundle(entry) {
  const done = new Map();
  const add = (file) => {
    if (done.has(file)) return;
    done.set(file, "");
    const text = readFileSync(file, "utf8");
    if (file.endsWith(".json")) {
      done.set(file, `module.exports = ${text};`);
      return;
    }
    let { outputText } = ts.transpileModule(text, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    });
    outputText = outputText.replace(/require\("([^"]+)"\)/g, (_, to) => {
      if (!/^[.@]/.test(to) || to.startsWith("@babel"))
        throw new Error(`${to}, from ${file}`);
      const at = resolve(file, to);
      add(at);
      return `require("${relative(ROOT, at)}")`;
    });
    done.set(file, outputText);
  };
  add(entry);
  const all = [...done].map(
    ([file, code]) =>
      `${JSON.stringify(relative(ROOT, file))}: (module, exports, require) => {${code}\n}`
  );
  return `(() => { const all = {${all.join(",\n")}}; const had = {};
    const require = (id) => { if (!had[id]) { had[id] = { exports: {} }; all[id](had[id], had[id].exports, require); } return had[id].exports; };
    window.__it = require(${JSON.stringify(relative(ROOT, entry))}); })();`;
}

export async function open(entry) {
  const browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--mute-audio",
      "--autoplay-policy=no-user-gesture-required",
      "--use-angle=metal",
    ],
  });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("page:", e.message));
  page.on("console", (m) => console.log("page:", m.text()));
  await page.route("http://tattletale.test/**", (route) => {
    const { pathname } = new URL(route.request().url());
    const file = join(ROOT, "public", decodeURIComponent(pathname));
    if (pathname === "/" || !existsSync(file))
      return route.fulfill({
        status: pathname === "/" ? 200 : 404,
        contentType: "text/html",
        body: "<!doctype html>",
      });
    return route.fulfill({ status: 200, body: readFileSync(file) });
  });
  await page.goto("http://tattletale.test/");
  await page.addScriptTag({ content: bundle(entry) });
  return { page, browser };
}

/** Two channels of numbers as a WAV. */
export function wav(channels, rate) {
  const n = channels[0].length;
  const b = Buffer.alloc(44 + n * 4);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + n * 4, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(2, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 4, 28);
  b.writeUInt16LE(4, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i += 1)
    for (let c = 0; c < 2; c += 1)
      b.writeInt16LE(
        Math.round(Math.max(-1, Math.min(1, channels[c][i])) * 32767),
        44 + i * 4 + c * 2
      );
  return b;
}
