import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PATIENCE_MS } from "@/lib/quiz/api";
import * as budget from "../src/budget";

/** Reading and writing the database, before and after. Generous. */
const DATABASE_MS = 4_000;

it("fits each time inside the next", () => {
  const { HEAR_MS, JUDGE_MS, DEADLINE_MS, HOLD_MS, RETRY_WAIT_MS } = budget;
  expect(HEAR_MS + JUDGE_MS).toBeLessThan(DEADLINE_MS);
  // A load that hangs ends /warm before the function's own time is up.
  expect(budget.LOAD_MS).toBeGreaterThan(HEAR_MS);
  expect(budget.LOAD_MS * 2).toBeLessThan(budget.MACHINE.timeoutSeconds * 1000);
  expect(DEADLINE_MS + DATABASE_MS).toBeLessThan(HOLD_MS);
  expect(HOLD_MS).toBeLessThan(RETRY_WAIT_MS);
  // Sent again: it waits for the first, then has a whole go of its own.
  expect(RETRY_WAIT_MS + HOLD_MS + DATABASE_MS).toBeLessThan(
    budget.MACHINE.timeoutSeconds * 1000
  );
});

it("never cuts off a slow upload the page still waits for", () => {
  expect(budget.BODY_MS).toBeGreaterThan(PATIENCE_MS);
  expect(budget.BODY_MS).toBeLessThan(budget.MACHINE.timeoutSeconds * 1000);
});

it("is what deploy.sh asks Google for", () => {
  const path = join(__dirname, "../../../scripts/quiz/deploy.sh");
  const { cpu, memory, concurrency, maxInstances, timeoutSeconds } =
    budget.MACHINE;
  const script = readFileSync(path, "utf8");
  expect(script).toContain(
    `--cpu=${cpu} --memory=${memory.replace("GiB", "Gi")} --concurrency=${concurrency} --timeout=${timeoutSeconds}s\n`
  );
  expect(script).toContain(` --max-instances=${maxInstances}\n`);
  expect(script).not.toContain("--min-instances=");
});
