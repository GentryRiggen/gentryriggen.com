import { readFileSync } from "node:fs";
import { parse } from "yaml";

// What must stay true of the two workflows, whoever edits them: one can reach the
// children's recordings, and the other runs a pull request's code.

interface Step {
  uses?: string;
  run?: string;
  with?: Record<string, unknown>;
  env?: Record<string, string>;
}
interface Job {
  needs?: string;
  if?: string;
  uses?: string;
  secrets?: unknown;
  permissions?: Record<string, string>;
  "runs-on"?: string;
  "timeout-minutes"?: number;
  steps?: Step[];
}
interface Workflow {
  on: Record<string, { branches?: string[]; paths?: string[] } | null>;
  permissions: Record<string, string>;
  concurrency: { group: string; "cancel-in-progress": boolean; queue?: string };
  jobs: Record<string, Job>;
}

const FILE = ".github/workflows/quiz-deploy.yml";
const TESTS = ".github/workflows/quiz-tests.yml";
const read = (path: string) => readFileSync(path, "utf8");
const deploy: Workflow = parse(read(FILE));
const tests: Workflow = parse(read(TESTS));
const setup = read("scripts/quiz/cloud-setup.sh");
const steps = deploy.jobs.deploy.steps!;
const using = (action: string) =>
  steps.find(({ uses }) => uses?.startsWith(`${action}@`))!;

describe("quiz-deploy.yml", () => {
  it("starts only from a push to main, or by hand", () => {
    expect(deploy.on).toEqual({
      push: {
        branches: ["main"],
        paths: [
          "functions/quiz/**",
          "lib/quiz/**",
          "scripts/quiz/deploy.sh",
          FILE,
          TESTS,
        ],
      },
      workflow_dispatch: null,
    });
  });

  it("runs one at a time, and never stops one half way", () => {
    expect(deploy.concurrency).toEqual({
      group: "quiz-deploy",
      "cancel-in-progress": false,
      queue: "max",
    });
    for (const job of Object.values(deploy.jobs))
      expect(job).not.toHaveProperty("concurrency");
  });

  it("tests first, with nothing to sign in with", () => {
    expect(Object.keys(deploy.jobs)).toEqual(["tests", "deploy"]);
    expect(deploy.permissions).toEqual({});
    expect(deploy.jobs.tests).toEqual({
      name: expect.any(String),
      permissions: { contents: "read" },
      uses: `./${TESTS}`,
    });
  });

  it("signs in from one job alone, on main, on GitHub's machine", () => {
    const { deploy: job } = deploy.jobs;
    expect(job.needs).toBe("tests");
    expect(job.if).toBe("github.ref == 'refs/heads/main'");
    expect(job.permissions).toEqual({ contents: "read", "id-token": "write" });
    expect(job["runs-on"]).toBe("ubuntu-latest");
    expect(job["timeout-minutes"]).toBeLessThanOrEqual(60);
    expect(read(FILE).match(/id-token/g)).toHaveLength(1);
  });

  it("runs nothing there but deploy.sh", () => {
    const actions = steps.flatMap(({ uses }) => uses?.split("@")[0] ?? []);
    expect(actions).toEqual([
      "actions/checkout",
      "google-github-actions/setup-gcloud",
      "google-github-actions/auth",
    ]);
    const code = steps.flatMap(({ run }) => run ?? []);
    expect(code).toHaveLength(2);
    expect(code[1]).toBe('bash scripts/quiz/deploy.sh --from-github "$COMMIT"');
    expect(code.join("\n")).not.toMatch(
      /\b(npm|npx|node|yarn|pnpm|source)\b|\$\{\{/
    );
    expect(using("actions/checkout").with).toEqual({
      "fetch-depth": 0,
      "persist-credentials": false,
    });
    expect(using("google-github-actions/auth").with).toEqual({
      workload_identity_provider: "${{ vars.GCP_QUIZ_PROVIDER }}",
      service_account: "${{ vars.GCP_QUIZ_SA }}",
    });
    expect(read(FILE)).not.toMatch(/secrets\.|pull_request|self-hosted/);
  });

  it("uses the gcloud its permissions were read from", () => {
    const { version } = using("google-github-actions/setup-gcloud").with!;
    expect(version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(setup).toContain(`\`gcloud functions deploy\` (${version})`);
  });

  it("is the file Google's side trusts", () => {
    for (const script of [setup, read("scripts/quiz/deploy.sh")])
      expect(script).toContain(`readonly WORKFLOW=${FILE}\n`);
  });
});

describe("quiz-tests.yml", () => {
  it("can only read, whoever starts it", () => {
    expect(Object.keys(tests.on)).toEqual(["workflow_call", "pull_request"]);
    expect(tests.permissions).toEqual({ contents: "read" });
    for (const job of Object.values(tests.jobs))
      expect(job).not.toHaveProperty("permissions");
    expect(read(TESTS)).not.toMatch(
      /secrets\.|google-github-actions|id-token:/
    );
  });

  it("never shares its caller's queue", () => {
    const { group } = tests.concurrency;
    // In a called workflow, github.workflow is the caller's name.
    expect(group).not.toContain("github.workflow");
    expect(group.startsWith(deploy.concurrency.group)).toBe(false);
  });
});

it("leaves updates of the function's packages to a person", () => {
  const { packageRules } = JSON.parse(read("renovate.json"));
  // The last rule that matches wins.
  expect(packageRules.at(-1)).toMatchObject({
    matchFileNames: ["functions/quiz/**"],
    automerge: false,
    minimumReleaseAge: "14 days",
  });
});

it("pins every action to a commit", () => {
  const all = [deploy, tests].flatMap(({ jobs }) =>
    Object.values(jobs).flatMap(({ uses, steps: own = [] }) => [
      uses,
      ...own.map((step) => step.uses),
    ])
  );
  const used = all.filter((uses) => uses !== undefined);
  expect(used.length).toBeGreaterThan(6);
  for (const uses of used)
    expect(uses).toMatch(/^(\.\/\.github\/[\w./-]+|[\w./-]+@[0-9a-f]{40})$/);
});
