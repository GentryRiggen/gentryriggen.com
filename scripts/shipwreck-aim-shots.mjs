#!/usr/bin/env node
/**
 * Screenshots of the ram aim screen (the What if in ram mode) on a phone
 * held upright, a phone on its side and an iPad mini both ways (1.56.1):
 * plain ram mode (the Fitzgerald aimed at the Titanic) and two challenges
 * (the riverboat roll, and the Empress one whose sea is locked).
 *
 *   node scripts/shipwreck-aim-shots.mjs <baseURL> <prefix> [startNN] [only]
 *
 * Needs a dev server or a served e2e build. Saves `<OUT>/<NN>-<prefix>-
 * <screen>-<device>.png` and its caption in `<OUT>/captions.txt` (a re-run
 * replaces its line). The Next dev badge is hidden. Each shot is the whole
 * screen as a player sees it (no scrolling); a `-scrolled` shot follows
 * when the page scrolls, to show what is below the fold.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { chromium, devices } from "@playwright/test";

const [
  baseURL = "http://localhost:3000",
  prefix = "after",
  startAt = "1",
  only = "",
] = process.argv.slice(2);
/** `only`: a comma list of `<screen>/<device>` (either part may be `*`). */
const pick = only ? only.split(",").map((x) => x.split("/")) : null;
const picked = (screen, dev) =>
  !pick ||
  pick.some(
    ([s, d = "*"]) => (s === "*" || s === screen) && (d === "*" || d === dev)
  );
const OUT = "/Users/griggen/dev/code/personal/shipwreck-shots/phone-aim";
const CAPTIONS = join(OUT, "captions.txt");

const DEVICES = [
  ["phone", "iPhone, upright (390x844)", { width: 390, height: 844 }, true],
  [
    "phone-side",
    "iPhone on its side (844x390)",
    { width: 844, height: 390 },
    true,
  ],
  [
    "ipad-mini",
    "iPad mini on its side (1133x744)",
    { width: 1133, height: 744 },
    true,
  ],
  [
    "ipad-mini-up",
    "iPad mini upright (744x1133)",
    { width: 744, height: 1133 },
    true,
  ],
];

const SCREENS = [
  ["ram", "ram mode: the Fitzgerald aimed at the Titanic"],
  ["heritage", "challenge: roll the riverboat American Heritage over"],
  ["empress", "challenge with a locked sea (the foggy night only)"],
];

function writeCaption(file, caption) {
  const prev = existsSync(CAPTIONS)
    ? readFileSync(CAPTIONS, "utf8").split("\n").filter(Boolean)
    : [];
  const lines = prev.filter((l) => !l.startsWith(`${file} — `));
  lines.push(`${file} — ${caption}`);
  lines.sort();
  writeFileSync(CAPTIONS, lines.join("\n") + "\n");
}

async function openScreen(page, screen) {
  await page.goto(`${baseURL}/shipwreck`, { timeout: 300000 });
  await page.waitForFunction(
    () => Boolean(window.__shipwreck?.openChallenge),
    null,
    {
      timeout: 300000,
    }
  );
  if (screen === "ram") {
    await page.getByTestId("shipwreck-ship-titanic").click();
    await page.evaluate(() => window.__shipwreck.setWreck("olympic"));
    await page.evaluate(() => window.__shipwreck.setRammer("fitzgerald"));
    await page.waitForFunction(
      () => window.__shipwreck.rammer() === "fitzgerald"
    );
    await page.getByTestId("shipwreck-what-if").click();
  } else {
    const id = screen === "heritage" ? "heritage-roll" : "empress-fast";
    await page.evaluate((c) => window.__shipwreck.openChallenge(c), id);
  }
  await page.getByTestId("shipwreck-ram-aim").waitFor({ timeout: 60000 });
  await page.addStyleTag({
    content: "nextjs-portal{display:none!important}",
  });
  await page.waitForTimeout(1500);
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
let n = Number(startAt);
const errors = [];
try {
  for (const [screen, what] of SCREENS) {
    for (const [dev, label, viewport, touch] of DEVICES) {
      if (!picked(screen, dev)) continue;
      const ctx = await browser.newContext({
        viewport,
        deviceScaleFactor: 2,
        hasTouch: touch,
        isMobile: dev.startsWith("phone"),
        userAgent: dev.startsWith("phone")
          ? devices["iPhone 13"].userAgent
          : undefined,
      });
      const page = await ctx.newPage();
      page.on("pageerror", (e) =>
        errors.push(`${screen}/${dev}: ${e.message}`)
      );
      try {
        await openScreen(page, screen);
        const file = `${String(n).padStart(2, "0")}-${prefix}-${screen}-${dev}.png`;
        await page.screenshot({ path: join(OUT, file) });
        writeCaption(file, `${prefix}: ${what}, ${label}`);
        console.log(file);
        n += 1;
        const editor = page.getByTestId("shipwreck-editor");
        const scrolls = await editor.evaluate(
          (el) => el.scrollHeight > el.clientHeight + 2
        );
        if (scrolls) {
          await editor.evaluate((el) => el.scrollTo(0, el.scrollHeight));
          await page.waitForTimeout(400);
          const f2 = `${String(n).padStart(2, "0")}-${prefix}-${screen}-${dev}-scrolled.png`;
          await page.screenshot({ path: join(OUT, f2) });
          writeCaption(f2, `${prefix}: the same, scrolled to the bottom`);
          console.log(f2);
          n += 1;
        }
      } catch (e) {
        console.error(`FAILED ${screen}/${dev}: ${e.message}`);
        process.exitCode = 1;
      }
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
if (errors.length)
  console.error("page errors:\n" + [...new Set(errors)].join("\n"));
