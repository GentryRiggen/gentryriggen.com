import { spawn, spawnSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import {
  startFakeCloud,
  type Cloud,
  type LiveFunction,
} from "../testing/fakeCloud";

// Runs the real script in a throwaway git repository, against a pretend gcloud
// (scripts/quiz/testing/fakeCloud.ts). Nothing here reaches Google or GitHub.

const REPO = "GentryRiggen/gentryriggen.com";
const ORIGIN = "https://github.com/GentryRiggen/gentryriggen.com.git";
const SA = "gentryriggen.iam.gserviceaccount.com";
const FILES = {
  "scripts/quiz/deploy.sh": "", // the real one, copied in below
  "functions/quiz/package.json": '{"name":"quiz"}',
  "functions/quiz/src/index.ts": "export const quiz = 1;",
  "functions/quiz/.gitignore": "lib/\n",
  "lib/quiz/types.ts": "export type A = 1;",
  "lib/other/secret.ts": "not the quiz",
};

const dir = mkdtempSync(join(tmpdir(), "quiz-deploy-"));
const bin = join(dir, "bin");
const temp = join(dir, "tmp");
const base = join(dir, "base");
const ran = join(dir, "forbidden");
let fake: Awaited<ReturnType<typeof startFakeCloud>>;
let count = 0;

/** What cloud-setup.sh gives quiz-deployer, and the two accounts it may use. */
const MAY = /^readonly DEPLOY_PERMISSIONS=(.*)$/m
  .exec(readFileSync(resolve("scripts/quiz/cloud-setup.sh"), "utf8"))![1]
  .split(",")
  .concat(`actAs quiz-api@${SA}`, `actAs quiz-build@${SA}`);

// These tests may themselves run on GitHub.
const ownEnv = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !name.startsWith("GITHUB_"))
);
const env = (id = "", main = ""): NodeJS.ProcessEnv => ({
  ...(ownEnv as NodeJS.ProcessEnv),
  QUIZ_DEPLOY_WAIT: "0",
  PATH: `${bin}:${process.env.PATH}`,
  TMPDIR: temp,
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  QUIZ_FAKE_PROJECT: id,
  QUIZ_FAKE_MAIN: main,
});
function git(repo: string, ...args: string[]) {
  const who = ["-c", "user.name=t", "-c", "user.email=t@example.com"];
  const { status, stdout, stderr } = spawnSync(
    "/usr/bin/git",
    ["-C", repo, ...who, ...args],
    { encoding: "utf8", env: env() }
  );
  if (status !== 0) throw new Error(`git ${args.join(" ")}: ${stderr}`);
  return stdout.trim();
}
const write = (repo: string, path: string, text: string) => {
  mkdirSync(dirname(join(repo, path)), { recursive: true });
  writeFileSync(join(repo, path), text);
};
const commit = (repo: string, subject = "feat(quiz): more") => {
  git(repo, "add", "-A", "-f");
  git(repo, "commit", "-q", "--allow-empty", "-m", subject);
  return git(repo, "rev-parse", "HEAD");
};

/** A fresh clone at a commit on main, changed. */
function clone(change: (repo: string) => void = () => {}) {
  const repo = join(dir, `clone${++count}`);
  cpSync(base, repo, { recursive: true });
  change(repo);
  return repo;
}

// `deploy` counts only when typed at a terminal, so this gives the script one.
const TERMINAL = `
import os, pty, sys
pid, fd = pty.fork()
if pid == 0: os.execv("/bin/bash", ["/bin/bash"] + sys.argv[2:])
os.write(fd, sys.argv[1].encode())
while True:
    try: data = os.read(fd, 4096)
    except OSError: break
    if not data: break
    os.write(1, data)
sys.exit(os.waitpid(pid, 0)[1] >> 8)
`;

interface Options {
  args?: string[];
  answer?: string;
  /** What GitHub's main is; the clone's own HEAD if left out. */
  main?: string;
  cloud?: Partial<Cloud>;
  noTerminal?: boolean;
  /** Run by quiz-deploy.yml, as quiz-deployer; changes what GitHub says. */
  github?: Record<string, string | undefined>;
}
/** One at a time in a clone: two fetches at once trip over git's lock. */
const running = new Map<string, Promise<unknown>>();
function run(repo: string, options: Options = {}) {
  const before = running.get(repo) ?? Promise.resolve();
  const mine = before.then(() => runNow(repo, options));
  running.set(
    repo,
    mine.catch(() => undefined)
  );
  return mine;
}

async function runNow(repo: string, options: Options) {
  const head = git(repo, "rev-parse", "HEAD");
  const cloud = {
    fail: {},
    apis: ["cloudfunctions.googleapis.com"],
    policy: { bindings: [] },
    config: { project: "gentryriggen" },
    ...(options.github && { may: MAY }),
    ...options.cloud,
  } as Cloud;
  const { id, calls } = fake.add(cloud);
  const script = [join(repo, "scripts/quiz/deploy.sh")];
  const args = script.concat(
    options.args ?? (options.github ? ["--from-github", head] : [head])
  );
  const answer = options.answer ?? "deploy\n";
  const noTerminal = options.noTerminal ?? Boolean(options.github);
  const child = spawn(
    noTerminal ? "/bin/bash" : "/usr/bin/python3",
    noTerminal ? args : ["-c", TERMINAL, answer, ...args],
    {
      env: {
        ...env(id, options.main ?? head),
        ...(options.github && {
          GITHUB_ACTIONS: "true",
          GITHUB_REPOSITORY: REPO,
          GITHUB_REF: "refs/heads/main",
          GITHUB_SHA: head,
          GITHUB_EVENT_NAME: "push",
          GITHUB_WORKFLOW_REF: `${REPO}/.github/workflows/quiz-deploy.yml@refs/heads/main`,
          ...options.github,
        }),
      },
      cwd: dir,
    }
  );
  let out = "";
  child.stdout.on("data", (chunk) => (out += chunk));
  child.stderr.on("data", (chunk) => (out += chunk));
  child.stdin.on("error", () => {});
  child.stdin.end(noTerminal ? answer : "");
  const code = await new Promise((done) => child.on("close", done));
  return {
    code,
    out: out.replaceAll("\r\n", "\n"),
    asked: calls.map((c) => c.line),
    writes: calls.filter((c) => c.mutates).map((c) => c.line),
    uploads: cloud.uploads ?? [],
  };
}

const LIVE: LiveFunction = {
  name: "projects/gentryriggen/locations/us-central1/functions/quiz",
  updateTime: "2027-01-02T03:04:05Z",
  state: "ACTIVE",
  serviceConfig: { serviceAccountEmail: `quiz-api@${SA}` },
  buildConfig: {
    serviceAccount: `projects/gentryriggen/serviceAccounts/quiz-build@${SA}`,
  },
};

jest.setTimeout(60_000);

describe("deploy.sh", () => {
  beforeAll(async () => {
    for (const path of [bin, temp, base]) mkdirSync(path);
    fake = await startFakeCloud(bin);
    // Fetching gives the main the test chose, in place of GitHub's.
    writeFileSync(
      join(bin, "git"),
      `#!/bin/bash
[ "$1" = fetch ] || exec /usr/bin/git "$@"
[ "$*" = "fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main" ] || exit 9
[ "$QUIZ_FAKE_MAIN" != offline ] || exit 1
exec /usr/bin/git update-ref refs/remotes/origin/main "$QUIZ_FAKE_MAIN"
`
    );
    for (const tool of ["npm", "npx", "node", "yarn", "pnpm"])
      writeFileSync(
        join(bin, tool),
        `#!/bin/bash\necho "${tool} $*" >>"${ran}"\nexit 1\n`
      );
    for (const tool of readdirSync(bin)) chmodSync(join(bin, tool), 0o755);

    for (const [path, text] of Object.entries(FILES)) write(base, path, text);
    copyFileSync(
      resolve("scripts/quiz/deploy.sh"),
      join(base, "scripts/quiz/deploy.sh")
    );
    git(base, "init", "-q", "-b", "main");
    git(base, "remote", "add", "origin", ORIGIN);
    commit(base, "feat(quiz): the \u001b[31mfirst");
  });
  afterEach(() => {
    expect(existsSync(ran)).toBe(false);
    expect(readdirSync(temp)).toEqual([]);
  });
  afterAll(async () => {
    await fake.stop();
    rmSync(dir, { recursive: true, force: true });
  });

  it("deploys the commit's own files, and exactly as it should", async () => {
    const repo = clone((r) => {
      // None of this is in the commit.
      write(r, "functions/quiz/src/index.ts", "dirty");
      write(r, "functions/quiz/.env", "stray");
      write(r, "lib/quiz/types.ts", "dirty");
    });
    const { code, out, writes, uploads } = await run(repo);
    expect(out).toContain("answers, and turns strangers away (401)");
    expect(code).toBe(0);
    expect(uploads).toEqual([
      {
        "package.json": FILES["functions/quiz/package.json"],
        "src/index.ts": FILES["functions/quiz/src/index.ts"],
        ".gitignore": FILES["functions/quiz/.gitignore"],
        "lib/quiz/types.ts": FILES["lib/quiz/types.ts"],
        // Empty, so gcloud leaves nothing out.
        ".gcloudignore": "",
      },
    ]);
    expect(writes).toHaveLength(1);
    const source = / --source=(\S+)/.exec(writes[0])![1];
    expect(source.startsWith(temp)).toBe(true);
    const command = [
      "gcloud functions deploy quiz --gen2 --region=us-central1",
      "--project=gentryriggen --runtime=nodejs24 --entry-point=quiz",
      `--trigger-http --source=${source} --max-instances=2`,
      `--run-service-account=quiz-api@${SA}`,
      `--build-service-account=projects/gentryriggen/serviceAccounts/quiz-build@${SA}`,
      "--cpu=8 --memory=8Gi --concurrency=8 --timeout=120s",
      "--set-secrets=QUIZ_OPENROUTER_KEY=QUIZ_OPENROUTER_KEY:latest",
      `--update-labels=commit=${git(repo, "rev-parse", "HEAD")} --format=none`,
    ].join(" ");
    expect(writes[0]).toBe(command);

    const [asked] = out.split("Deployed.");
    expect(asked).toContain(git(repo, "rev-parse", "HEAD"));
    expect(asked).toMatch(/\d{4}-\d\d-\d\d {2}feat\(quiz\): the \[31mfirst\n/);
    expect(asked).toContain("the newest on main");
    expect(asked).toContain("this is the first deploy");
    expect(asked).toContain(`Command   ${command}\n`);
    expect(asked).not.toContain("t@example.com");
    expect(asked).toContain("nothing to compare with");
  });

  it("says what is live, and when the commit isn't the newest", async () => {
    const repo = clone((r) => {
      commit(r);
      commit(r);
    });
    const main = git(repo, "rev-parse", "HEAD");
    git(repo, "checkout", "-q", "HEAD~2");
    const { code, out, writes } = await run(repo, {
      main,
      cloud: { functions: [{ ...LIVE, name: `${LIVE.name}-other` }, LIVE] },
    });
    expect(code).toBe(0);
    expect(out).toContain("NOT the newest: main is 2 commits further on");
    expect(out).toContain(
      `last changed 2027-01-02T03:04:05Z, runs as quiz-api@${SA}, built as quiz-build@${SA}\n`
    );
    expect(out).toContain("doesn't say which commit it came from");
    expect(out).not.toContain("git diff");
    expect(writes.join()).not.toContain("unauthenticated");
  });

  it("shows what changes from the live commit, forwards and back", async () => {
    let old = "";
    let side = "";
    const repo = clone((r) => {
      old = git(r, "rev-parse", "HEAD");
      git(r, "checkout", "-q", "-b", "side");
      side = commit(r);
      git(r, "checkout", "-q", "main");
      write(r, "lib/quiz/types.ts", "export type A = 2;\nexport type B = 3;");
      // Shows as "Bin", and would hide its lines.
      write(r, ".gitattributes", "package.json -diff\n");
      write(r, "functions/quiz/package.json", '{"name":"sly"}');
      write(r, "lib/other/secret.ts", "changed");
      commit(r);
    });
    const main = git(repo, "rev-parse", "HEAD");
    const back = clone((r) => {
      rmSync(r, { recursive: true });
      cpSync(repo, r, { recursive: true });
      git(r, "checkout", "-q", old);
    });
    const live = (commit: string, state = "ACTIVE") => ({
      main,
      cloud: { functions: [{ ...LIVE, state, labels: { commit } }] },
    });
    const evil = `${old}; touch ${ran}`;
    const [on, backed, same, unknown, bad, long, failed, stray] =
      await Promise.all([
        run(repo, live(old)),
        run(back, live(main)),
        run(repo, live(main)),
        run(repo, live("0".repeat(40))),
        run(repo, live(evil)),
        run(repo, live(`${old}0`)),
        run(repo, live(old, "FAILED")),
        run(repo, live(side)),
      ]);
    const paths = "-- scripts/quiz functions/quiz lib/quiz | cat -v | less\n";
    expect(on.out).toMatch(
      / lib\/quiz\/types.ts +\| +3 \+\+-\n 2 files changed/
    );
    expect(on.out).toContain("functions/quiz/package.json | Bin");
    const read = /To read it all: git (.*) \| cat -v \| less\n/
      .exec(on.out)![1]
      .split(" ");
    expect(git(repo, ...read)).toContain('+{"name":"sly"}');
    expect(on.out).toContain(`git diff --text ${old}..${main} ${paths}`);
    expect(backed.out).toMatch(
      / lib\/quiz\/types.ts +\| +3 \+--\n 2 files changed/
    );
    expect(backed.out).toContain(`git diff --text ${main}..${old} ${paths}`);
    expect(backed.out).toContain("NOT the newest: main is 1 commits");
    expect(backed.uploads[0]["lib/quiz/types.ts"]).toBe("export type A = 1;");
    expect(same.out).toContain("no change in these three folders");
    expect(unknown.out).toContain("isn't in this clone");
    expect(stray.out).toContain(`${side}, was never on main`);
    for (const { out } of [bad, long]) {
      expect(out).toContain("doesn't say which commit it came from");
      expect(out).not.toContain("git diff");
    }
    expect(bad.out).not.toContain("touch");
    expect(failed.out).toContain("state FAILED: what runs may be older");
    expect(on.out).not.toContain("state ACTIVE");
    for (const { code } of [
      on,
      backed,
      same,
      unknown,
      bad,
      long,
      failed,
      stray,
    ])
      expect(code).toBe(0);
  });

  it("changes nothing unless deploy is typed at a terminal", async () => {
    const repo = clone();
    const runs = await Promise.all([
      ...["\n", "yes\n", "Deploy\n", "deploy it\n", "\u0004"].map((answer) =>
        run(repo, { answer })
      ),
      run(repo, { noTerminal: true }),
      run(repo, { noTerminal: true, answer: "" }),
    ]);
    for (const { code, out, writes } of runs) {
      expect(out).toContain("Nothing was changed.");
      expect({ code, writes }).toEqual({ code: 1, writes: [] });
    }
  });

  it("says so when the deploy fails", async () => {
    const { code, out } = await run(clone(), {
      cloud: { fail: { "functions deploy": 1 } },
    });
    expect(code).toBe(1);
    expect(out).toContain("THE DEPLOY FAILED");
    expect(out).not.toContain("Deployed.");
  });

  it("isn't happy until this commit is live and strangers are refused", async () => {
    const repo = clone();
    const odd = (change: (live: LiveFunction) => void) =>
      run(repo, {
        cloud: {
          meanwhile: ["functions deploy", (c) => change(c.functions![0])],
        },
      });
    const kids = (...codes: number[]) => ({ kids: codes });
    const live = { functions: [LIVE] };
    const [slow, first, later, github, open, broken, ...wrong] =
      await Promise.all([
        run(repo, { cloud: { ...live, ...kids(500, 403, 404, 401) } }),
        run(repo, { cloud: kids(403) }),
        run(repo, { cloud: { ...live, ...kids(403) } }),
        run(repo, { github: {}, cloud: { ...live, ...kids(403) } }),
        run(repo, { cloud: kids(200) }),
        run(repo, { cloud: kids(500) }),
        odd((f) => (f.state = "FAILED")),
        odd((f) => (f.labels = { commit: "0".repeat(40) })),
        odd((f) => (f.serviceConfig.serviceAccountEmail = `other@${SA}`)),
        odd((f) => delete f.buildConfig.serviceAccount),
        odd((f) => (f.serviceConfig.allTrafficOnLatestRevision = false)),
        odd((f) => delete f.serviceConfig.allTrafficOnLatestRevision),
      ]);
    const asks = ({ asked }: { asked: string[] }) =>
      asked.filter((line) => line.startsWith("curl")).length;
    expect(slow.code).toBe(0);
    expect([slow, first, later, github, open].map(asks)).toEqual([
      4, 1, 12, 12, 12,
    ]);
    const invite =
      "gcloud functions add-invoker-policy-binding quiz --region=us-central1 --member=allUsers --project=gentryriggen";
    for (const { out } of [first, later]) expect(out).toContain(invite);
    expect(github.out).toContain("should be told 401, and got: 403");
    expect(github.out).not.toContain("add-invoker");
    expect(open.out).toContain("got: 200");
    expect(broken.out).toContain("got: 500");
    for (const { out } of wrong)
      expect(out).toContain("the function isn't as this script leaves it");
    for (const { code, out } of [
      first,
      later,
      github,
      open,
      broken,
      ...wrong,
    ]) {
      expect(code).toBe(1);
      expect(out).toContain("DEPLOYED, BUT NOT RIGHT");
      expect(out).not.toContain("Deployed. ");
    }
  });

  it("never prints the address an upload is sent to", async () => {
    const [hand, github] = await Promise.all([
      run(clone(), { cloud: { uploadFails: true } }),
      run(clone(), {
        github: {},
        cloud: { uploadFails: true, functions: [LIVE] },
      }),
    ]);
    for (const { code, out } of [hand, github]) {
      expect(code).toBe(1);
      expect(out).toContain("a.zip?(hidden) Status: [500]");
      expect(out).toContain("THE DEPLOY FAILED");
      expect(out).not.toMatch(/sEcReT|GoogleAccessId/);
    }
  });

  describe("from GitHub", () => {
    const live = { functions: [LIVE] };

    it("deploys the same way, unasked, with only what quiz-deployer may do", async () => {
      const repo = clone();
      const [hand, push, pressed] = await Promise.all([
        run(repo, { cloud: live }),
        run(repo, { github: {}, cloud: live }),
        run(repo, {
          github: { GITHUB_EVENT_NAME: "workflow_dispatch" },
          cloud: live,
        }),
      ]);
      const same = (line: string) => line.replace(/--source=\S+/, "");
      for (const { code, out, writes, uploads } of [push, pressed]) {
        expect(out).toContain("Deployed. ");
        expect(code).toBe(0);
        expect(writes.map(same)).toEqual(hand.writes.map(same));
        expect(uploads).toEqual(hand.uploads);
        expect(out).not.toContain('Type "deploy"');
      }
      // Every permission it holds is needed: without any one, it fails.
      const without = await Promise.all(
        MAY.map((one) =>
          run(repo, {
            github: {},
            cloud: { ...live, may: MAY.filter((p) => p !== one) },
          })
        )
      );
      expect(MAY).toHaveLength(8);
      expect(without.map(({ code }) => code)).toEqual(MAY.map(() => 1));
    });

    it("leaves it to the newer push when main's function has moved on", async () => {
      const go = (change: (repo: string) => void) => {
        const repo = clone((r) => {
          change(r);
          commit(r);
        });
        const main = git(repo, "rev-parse", "HEAD");
        git(repo, "checkout", "-q", "HEAD~1");
        return run(repo, { main, github: {}, cloud: live });
      };
      const [judge, api, flags, other] = await Promise.all([
        go((r) => write(r, "lib/quiz/types.ts", "newer")),
        go((r) => write(r, "functions/quiz/src/new.ts", "newer")),
        go((r) => write(r, "scripts/quiz/deploy.sh", "# newer")),
        go((r) => write(r, "lib/other/secret.ts", "newer")),
      ]);
      for (const { code, out, asked } of [judge, api, flags]) {
        expect(out).toContain("::notice title=Nothing deployed::");
        expect({ code, asked }).toEqual({ code: 0, asked: [] });
      }
      expect(other.out).toContain("Deployed. ");
      expect(other.code).toBe(0);
    });

    it("is only for that workflow, on main, at the pushed commit", async () => {
      const repo = clone();
      const head = git(repo, "rev-parse", "HEAD");
      const path = `${REPO}/.github/workflows`;
      const cases: [string, Options][] = [
        ...[
          { GITHUB_ACTIONS: "" },
          { GITHUB_REPOSITORY: "Other/gentryriggen.com" },
          { GITHUB_REF: "refs/heads/dev" },
          { GITHUB_SHA: "0".repeat(40) },
          { GITHUB_WORKFLOW_REF: `${path}/ci.yml@refs/heads/main` },
          { GITHUB_WORKFLOW_REF: `${path}/quiz-deploy.yml@refs/heads/dev` },
        ].map((github): [string, Options] => ["is only for", { github }]),
        ["is only for", { args: ["--from-github", head] }],
        ["event doesn't", { github: { GITHUB_EVENT_NAME: "pull_request" } }],
        ["give it one commit", { github: {}, args: ["--from-github"] }],
        ["give it one commit", { args: [head, "--from-github"] }],
        ["The first deploy is by hand", { github: {}, cloud: {} }],
      ];
      const found = await Promise.all(
        cases.map(async ([why, options]) => {
          const { code, out, writes } = await run(repo, {
            cloud: live,
            ...options,
          });
          return [out.includes(why) ? why : out, code, writes];
        })
      );
      expect(found).toEqual(cases.map(([why]) => [why, 1, []]));
    });
  });

  it("refuses everything that isn't a commit on the public main", async () => {
    const good = git(base, "rev-parse", "HEAD");
    const cloned = (change: (repo: string) => void, options: Options = {}) =>
      run(clone(change), options);
    const remote = (url: string) =>
      cloned((r) => git(r, "remote", "set-url", "origin", url));
    const committed = (change: (repo: string) => void) =>
      cloned((r) => {
        change(r);
        commit(r);
      });
    const link = (path: string) =>
      committed((r) => {
        rmSync(join(r, path), { recursive: true, force: true });
        symlinkSync("/etc", join(r, path));
      });
    const attributes = (path: string, text: string) =>
      committed((r) => write(r, path, text));
    const altered = "wouldn't go up as it is in the commit";
    const cases: [string, ReturnType<typeof run>][] = [
      ["give it one commit", run(base, { args: [] })],
      ["give it one commit", run(base, { args: [good, good] })],
      ["give it one commit", run(base, { args: [good.slice(0, 12)] })],
      ["give it one commit", run(base, { args: ["main"] })],
      ["give it one commit", run(base, { args: [`${good}\n`] })],
      ["origin is", remote("git@github.com:GentryRiggen/gentryriggen.com.git")],
      ["origin is", remote("https://github.com/Other/gentryriggen.com.git")],
      ["origin is", remote(ORIGIN.replace("https", "http"))],
      [
        "origin is",
        cloned((r) => git(r, "config", "url./elsewhere.insteadOf", ORIGIN)),
      ],
      ["couldn't fetch", run(base, { main: "offline" })],
      ["isn't on main", run(base, { args: ["0".repeat(40)] })],
      ["isn't on main", cloned((r) => commit(r), { main: good })],
      ["at another commit", cloned((r) => commit(r), { args: [good] })],
      [
        "isn't the one from that commit",
        cloned((r) =>
          spawnSync("/bin/bash", ["-c", "echo '#' >>scripts/quiz/deploy.sh"], {
            cwd: r,
          })
        ),
      ],
      [
        "There is no function to deploy yet",
        committed((r) => rmSync(join(r, "functions"), { recursive: true })),
      ],
      [
        "There is no function to deploy yet",
        committed((r) => rmSync(join(r, "lib/quiz"), { recursive: true })),
      ],
      ["There is no function to deploy yet", link("functions/quiz")],
      ["it holds links", link("functions/quiz/etc")],
      ["it holds links", link("lib/quiz/types.ts")],
      [
        "it holds links", // a submodule
        cloned((r) => {
          const entry = `160000,${good},functions/quiz/sub`;
          git(r, "update-index", "--add", "--cacheinfo", entry);
          git(r, "commit", "-q", "-m", "x");
        }),
      ],
      [
        altered,
        attributes("functions/quiz/.gitattributes", "src export-ignore"),
      ],
      [altered, attributes("functions/quiz/.gitattributes", "* eol=crlf\n")],
      [altered, attributes("lib/quiz/.gitattributes", "*.ts export-ignore")],
      [
        altered, // the clone's own
        cloned((r) =>
          write(r, ".git/info/attributes", "types.ts export-ignore")
        ),
      ],
      [
        altered, // the account's own
        cloned((r) => {
          write(r, ".git/mine", "types.ts export-ignore");
          const file = join(r, ".git/mine");
          git(r, "config", "core.attributesFile", file);
        }),
      ],
      [
        "a lib of its own",
        committed((r) => write(r, "functions/quiz/lib/quiz/a.ts", "x")),
      ],
      [
        "gcloud is set to 'other'",
        run(base, { cloud: { config: { project: "other" } } }),
      ],
      ["gcloud is set to ''", run(base, { cloud: { config: {} } })],
      [
        "couldn't read what is live",
        run(base, { cloud: { fail: { "functions describe": 9 } } }),
      ],
    ];
    const found = await Promise.all(
      cases.map(async ([why, running]) => {
        const { code, out, writes } = await running;
        const said = out.includes("STOPPED, and nothing was changed: ");
        return [out.includes(why) && said ? why : out, code, writes];
      })
    );
    expect(found).toEqual(cases.map(([why]) => [why, 1, []]));
  });
});
