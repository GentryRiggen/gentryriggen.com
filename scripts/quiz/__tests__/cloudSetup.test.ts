import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  copyOf,
  startFakeCloud,
  type Binding,
  type Cloud,
  type Policy,
} from "../testing/fakeCloud";

// Runs the real script against a pretend gcloud and curl
// (scripts/quiz/testing/fakeCloud.ts). Nothing here reaches Google.

const SCRIPT = resolve("scripts/quiz/cloud-setup.sh");
const DOMAIN = "gentryriggen.iam.gserviceaccount.com";
const API = `quiz-api@${DOMAIN}`;
const BUILD = `quiz-build@${DOMAIN}`;
const SITE = `site-deployer@${DOMAIN}`;
const ROLLUP = `serviceAccount:analytics-rollup@${DOMAIN}`;
const COMPUTE = "123-compute@developer.gserviceaccount.com";
const POOL =
  "principalSet://iam.googleapis.com/projects/123/locations/global/workloadIdentityPools/github";
const PROVIDERS =
  "projects/123/locations/global/workloadIdentityPools/github/providers";
const UNSAFE =
  "NOT SAFE TO PUT THE FUNCTION LIVE: GitHub may already be able to replace it. See !!! above.";
const LIMIT = 'resource.name=="projects/gentryriggen/databases/(default)"';
const REFUSED = {
  code: 403,
  body: '{"error": {"code": 403,\n"message": "Missing or insufficient permissions.", "status": "PERMISSION_DENIED"}}',
};

/** The project as it is before the quiz: the site's deployer and the roll-up. */
const before = (): Cloud => ({
  fail: {},
  stranger: REFUSED,
  rulesStatus: 200,
  apis: [
    "firebaserules",
    "firestore",
    "storage",
    "iam",
    "serviceusage",
    "cloudresourcemanager",
  ].map((a) => `${a}.googleapis.com`),
  policy: {
    bindings: [
      { role: "roles/owner", members: ["user:owner@example.com"] },
      { role: "roles/editor", members: [`serviceAccount:${COMPUTE}`] },
      { role: "roles/datastore.user", members: [ROLLUP] },
    ],
  },
  databases: [],
  releases: [
    {
      name: "projects/gentryriggen/releases/cloud.firestore",
      rulesetName: "projects/gentryriggen/rulesets/site",
    },
  ],
  bucket: null,
  secret: null,
  accounts: {
    [`analytics-rollup@${DOMAIN}`]: { policy: { bindings: [] } },
    [SITE]: { policy: { bindings: [] } },
    [COMPUTE]: { policy: { bindings: [] } },
  },
  roles: {},
  pools: {
    // Google's own, in every real project: asking for their logins is an error.
    "agents.global.proj-123.system.id.goog": [],
    "default.global.proj-123.system.id.goog": [],
    github: [
      {
        name: `${PROVIDERS}/gentryriggen-com-rollup`,
        state: "ACTIVE",
        attributeCondition:
          "assertion.repository_id == '42' && assertion.ref == 'refs/heads/main' && assertion.job_workflow_ref == 'Someone/some.site/.github/workflows/hardpoint-rollup.yml@refs/heads/main'",
        attributeMapping: {
          "google.subject": "assertion.sub",
          "attribute.workflow": "'hardpoint-rollup'",
        },
      },
      {
        name: `${PROVIDERS}/site`,
        state: "ACTIVE",
        attributeCondition: "assertion.repository_id == '42'",
        attributeMapping: { "google.subject": "assertion.sub" },
      },
    ],
  },
});

const dir = mkdtempSync(join(tmpdir(), "quiz-cloud-"));
let fake: Awaited<ReturnType<typeof startFakeCloud>>;

/** Runs the script on `cloud`, which it may change. */
async function run(cloud: Cloud, args: string | string[], input = "") {
  const { id, calls } = fake.add(cloud);
  const child = spawn("/bin/bash", [SCRIPT, ...[args].flat()], {
    env: {
      ...process.env,
      PATH: `${dir}:${process.env.PATH}`,
      QUIZ_FAKE_PROJECT: id,
      QUIZ_SETUP_WAIT: "0",
    },
  });
  let out = "";
  child.stdout.on("data", (chunk) => (out += chunk));
  child.stderr.on("data", (chunk) => (out += chunk));
  // It may stop before it reads its answer.
  child.stdin.on("error", () => {});
  child.stdin.end(input);
  const code = await new Promise((done) => child.on("close", done));
  const writes = calls.filter((c) => c.mutates).map((c) => c.line);
  return { code, out, calls, writes };
}
const apply = (cloud: Cloud) => run(cloud, "--apply", "yes\n");
const lock = (cloud: Cloud) => run(cloud, "--lock-rollup", "it is proved\n");

/** The project as --apply leaves it (made once, by the script), changed. */
let applied: Cloud;
const setUp = (change: (cloud: Cloud) => void = () => {}) => {
  const cloud = copyOf(applied);
  change(cloud);
  return cloud;
};
/** ... and with both steps by hand done. */
const finished = (change: (cloud: Cloud) => void = () => {}) =>
  setUp((cloud) => {
    cloud.secret!.versions.push({ state: "ENABLED" });
    cloud.policy.bindings = cloud.policy.bindings.filter(
      (b) => b.condition || !b.members.includes(ROLLUP)
    );
    change(cloud);
  });

const rollupConditions = (policy: Policy) =>
  policy.bindings
    .filter((b) => b.members.includes(ROLLUP))
    .map((b) => b.condition?.expression ?? "open");

/** Everything an account may do anywhere, as "place: role [condition]". */
function grantsOf(cloud: Cloud, email: string) {
  const places: [string, Policy][] = [
    ["project", cloud.policy],
    ["bucket", cloud.bucket!.policy],
    ["secret", cloud.secret!.policy],
    ...Object.entries(cloud.accounts).map(
      ([on, { policy }]): [string, Policy] => [on, policy]
    ),
  ];
  return places
    .flatMap(([place, { bindings }]) =>
      bindings
        .filter((b) => b.members.includes(`serviceAccount:${email}`))
        .map(
          (b) =>
            `${place}: ${b.role}${b.condition ? ` [${b.condition.expression}]` : ""}`
        )
    )
    .sort();
}

const wrong = (out: string) =>
  [...out.matchAll(/^WRONG {4}(.*)$/gm)].map((m) =>
    m[1].replaceAll(`@${DOMAIN}`, "")
  );

type Case = [string, (cloud: Cloud) => void];
/**
 * Runs every case at once (one at a time they would take most of a minute) and
 * expects the same few facts of each, by name.
 */
async function expectAll<T>(
  cases: Case[],
  facts: (change: Case[1]) => Promise<T>,
  expected: T
) {
  const found = await Promise.all(
    cases.map(async ([name, change]) => [name, await facts(change)])
  );
  expect(found).toEqual(cases.map(([name]) => [name, expected]));
}

jest.setTimeout(60_000);

describe("cloud-setup.sh", () => {
  let first: Awaited<ReturnType<typeof run>>;
  let never: Awaited<ReturnType<typeof run>>;
  beforeAll(async () => {
    fake = await startFakeCloud(dir);
    // Google takes a while to know a new API or account: refused three times.
    applied = before();
    applied.fail = {
      "run services list": 3,
      [`add-iam-policy-binding gentryriggen --member=serviceAccount:${API}`]: 3,
    };
    [first, never] = await Promise.all([
      apply(applied),
      apply({ ...before(), fail: { "builds list": 99 } }),
    ]);
  });
  afterAll(async () => {
    await fake.stop();
    rmSync(dir, { recursive: true, force: true });
  });

  it("is valid for the shell it runs in", () => {
    expect(spawnSync("/bin/bash", ["-n", SCRIPT]).status).toBe(0);
  });

  it("only says how to use it unless told exactly one thing to do", async () => {
    const wrong = [[], ["--aply"], ["--check", "--apply"]];
    for (const { code, out, calls } of await Promise.all(
      wrong.map((args) => run(before(), args))
    )) {
      expect(code).toBe(2);
      expect(out).toContain("--lock-rollup");
      expect(calls).toEqual([]);
    }
  });

  it("sets up an empty project", () => {
    expect(first.out).not.toContain("STOPPED");
    expect(first.code).toBe(0);
    expect(applied.databases).toEqual([
      {
        name: "projects/gentryriggen/databases/quiz",
        type: "FIRESTORE_NATIVE",
        locationId: "nam5",
        deleteProtectionState: "DELETE_PROTECTION_ENABLED",
      },
    ]);
    expect(applied.bucket!.meta).toMatchObject({
      location: "US",
      iamConfiguration: {
        publicAccessPrevention: "enforced",
        uniformBucketLevelAccess: { enabled: true },
      },
      softDeletePolicy: { retentionDurationSeconds: "0" },
      lifecycle: {
        rule: [{ action: { type: "Delete" }, condition: { age: 30 } }],
      },
    });
    expect(applied.apis).not.toContain("speech.googleapis.com");
    // The site's own rules are as they were, and none were made for the quiz.
    expect(applied.releases).toEqual(before().releases);
  });

  it("gives each account exactly what it needs, and nothing more", () => {
    expect(grantsOf(applied, API)).toEqual([
      "bucket: roles/storage.objectUser",
      'project: roles/datastore.user [resource.name=="projects/gentryriggen/databases/quiz"]',
      "secret: roles/secretmanager.secretAccessor",
    ]);
    expect(grantsOf(applied, BUILD)).toEqual([
      "project: roles/artifactregistry.writer",
      "project: roles/logging.logWriter",
      'project: roles/storage.objectViewer [resource.type == "storage.googleapis.com/Object" && (resource.name.startsWith("projects/_/buckets/gcf-v2-sources-") || resource.name.startsWith("projects/_/buckets/gcf-v2-uploads-") || resource.name.startsWith("projects/_/buckets/run-sources-"))]',
    ]);
    // Nobody else was let in to anything of the quiz's.
    const members = (policy: Policy) =>
      [...new Set(policy.bindings.flatMap((b) => b.members))].sort();
    expect(members(applied.bucket!.policy)).toEqual([
      "projectOwner:gentryriggen",
      `serviceAccount:${API}`,
    ]);
    expect(members(applied.secret!.policy)).toEqual([`serviceAccount:${API}`]);
    // Not even to the accounts themselves, and nothing was made for GitHub.
    for (const { policy } of Object.values(applied.accounts))
      expect(policy.bindings).toEqual([]);
    expect(Object.keys(applied.accounts)).toEqual([
      ...Object.keys(before().accounts),
      API,
      BUILD,
    ]);
    expect(applied.roles).toEqual({});
    expect(applied.pools).toEqual(before().pools);
    expect(first.writes.join("\n")).not.toMatch(
      /workload|roles create|deployer|serviceAccountUser/i
    );
  });

  it("makes exactly these changes to an empty project, and no other", () => {
    const give = (where: string, email: string, role: string, limit = "None") =>
      `${where} --member=serviceAccount:${email} --role=roles/${role} --condition=${limit}`;
    const project = "projects add-iam-policy-binding gentryriggen";
    const bucket =
      "storage buckets add-iam-policy-binding gs://gentryriggen-quiz-audio";
    const takeOff = (member: string, role: string) =>
      `storage buckets remove-iam-policy-binding gs://gentryriggen-quiz-audio --member=${member}:gentryriggen --role=roles/storage.${role} --condition=None`;
    const quizOnly =
      'expression=resource.name=="projects/gentryriggen/databases/quiz",title=quiz-database-only';
    const sourceOnly =
      'expression=resource.type == "storage.googleapis.com/Object" && (resource.name.startsWith("projects/_/buckets/gcf-v2-sources-") || resource.name.startsWith("projects/_/buckets/gcf-v2-uploads-") || resource.name.startsWith("projects/_/buckets/run-sources-")),title=function-source-only';
    const said = first.writes.map((line) =>
      line
        .replace(/^gcloud /, "")
        .replace(/ --project=gentryriggen$/, "")
        .replace(/(--lifecycle-file=)\S+/, "$1FILE")
    );
    expect(said).toEqual([
      "services enable cloudfunctions.googleapis.com run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com logging.googleapis.com secretmanager.googleapis.com iamcredentials.googleapis.com",
      "firestore databases create --database=quiz --location=nam5 --type=firestore-native --edition=standard --delete-protection",
      "iam service-accounts create quiz-api --display-name=Quiz function",
      "iam service-accounts create quiz-build --display-name=Quiz function builds",
      give(project, API, "datastore.user", quizOnly),
      give(project, BUILD, "logging.logWriter"),
      give(project, BUILD, "artifactregistry.writer"),
      give(project, BUILD, "storage.objectViewer", sourceOnly),
      "storage buckets create gs://gentryriggen-quiz-audio --location=US --uniform-bucket-level-access --public-access-prevention --soft-delete-duration=0 --lifecycle-file=FILE",
      takeOff("projectEditor", "legacyBucketOwner"),
      takeOff("projectViewer", "legacyBucketReader"),
      takeOff("projectEditor", "legacyObjectOwner"),
      give(bucket, API, "storage.objectUser"),
      "secrets create QUIZ_OPENROUTER_KEY --replication-policy=automatic",
      give(
        "secrets add-iam-policy-binding QUIZ_OPENROUTER_KEY",
        API,
        "secretmanager.secretAccessor"
      ),
      `${project} --member=${ROLLUP} --role=roles/datastore.user --condition=expression=${LIMIT},title=default-database-only`,
    ]);
  });

  it("stops if a change comes up that wasn't agreed to", async () => {
    const cloud = setUp((c) => (c.databases = []));
    // Somebody deletes the bucket after the typed yes.
    cloud.meanwhile = ["databases create", (c) => (c.bucket = null)];
    const { code, out, writes } = await apply(cloud);
    expect(out).toContain("wasn't on the list you agreed to: create bucket");
    expect(code).toBe(1);
    expect(writes).toHaveLength(1);
    expect(cloud.bucket).toBeNull();
  });

  it("then has nothing left to do but the two steps by hand", async () => {
    const [again, check, done] = await Promise.all([
      apply(setUp()),
      run(setUp(), "--check"),
      run(finished(), "--check"),
    ]);
    expect(again.writes).toEqual([]);
    expect(again.out).toContain("Nothing to change.");
    expect(again.code).toBe(0);
    expect(check.out).toContain("0 to apply, 2 for you, 0 to look into");
    expect(check.code).toBe(1);
    expect(done.out).toContain("All OK.");
    expect(done.out).not.toMatch(/^(MISSING|WRONG)/m);
    expect(done.code).toBe(0);
  });

  it("changes nothing without a typed yes", async () => {
    for (const { code, writes } of await Promise.all(
      ["", "y\n"].map((answer) => run(before(), "--apply", answer))
    )) {
      expect(writes).toEqual([]);
      expect(code).toBe(1);
    }
  });

  it("never writes in --check, and --apply finishes a half-done project", async () => {
    const half = setUp((c) => {
      c.secret = null;
      c.bucket!.policy.bindings[0].members.push("projectEditor:gentryriggen");
      delete c.accounts[BUILD];
      for (const b of c.policy.bindings)
        b.members = b.members.filter((m) => !m.includes("quiz-build"));
    });
    const check = async (cloud: Cloud) => {
      const was = copyOf(cloud);
      const { writes, code, calls } = await run(cloud, "--check");
      expect(calls.length).toBeGreaterThan(10);
      expect(writes).toEqual([]);
      expect(cloud).toEqual(was);
      expect(code).toBe(1);
    };
    const [mended] = await Promise.all([
      apply(half),
      check(copyOf(half)),
      check(before()),
    ]);
    expect(mended.code).toBe(0);
    for (const email of [API, BUILD])
      expect(grantsOf(half, email)).toEqual(grantsOf(applied, email));
  });

  it("stops at a failed read, and changes nothing", async () => {
    const lost = (text: string) => ({ ...before(), fail: { [text]: 99 } });
    const runs = [
      "get-iam-policy gentryriggen",
      "services list",
      "databases list",
      "buckets list",
      "roles list",
      "service-accounts list",
      "pools list",
      "providers list",
    ].map((text) => apply(lost(text)));
    runs.push(
      run(lost("get-iam-policy gentryriggen"), "--check"),
      lock(lost("get-iam-policy gentryriggen"))
    );
    for (const { code, out, writes } of await Promise.all(runs)) {
      expect(writes).toEqual([]);
      expect(code).toBe(1);
      expect(out).toContain("STOPPED");
    }
  });

  it("waits for new APIs and accounts, but not for ever", () => {
    expect(first.out).toContain("waiting for Google to catch up");
    expect(Object.values(applied.fail)).toEqual([-1, -1]);
    const reads = first.calls.map((c) => c.line).join("\n");
    for (const read of ["functions", "builds", "secrets", "logs"])
      expect(reads).toContain(`${read} list`);
    expect(never.code).toBe(1);
    expect(never.writes).toHaveLength(1);
    expect(
      never.calls.filter((c) => c.line.includes("builds list"))
    ).toHaveLength(12);
  });

  it("copes with a policy far over Linux's 128 KB for one argument", async () => {
    const cloud = finished((c) => {
      const crowd = (role: string) => ({
        role,
        members: Array.from(
          { length: 3000 },
          (_, i) => `user:somebody.with.a.long.name.${i}@example.com`
        ),
      });
      c.policy.bindings.push(crowd("roles/browser"), crowd("roles/viewer"));
      c.policy.bindings.push({
        role: "projects/gentryriggen/roles/other",
        members: [`serviceAccount:${SITE}`],
      });
    });
    expect(JSON.stringify(cloud.policy).length).toBeGreaterThan(250_000);
    const { code, out } = await run(cloud, "--check");
    expect(out).toContain("All OK.");
    expect(code).toBe(0);
    // It still says who else can probably get in.
    const list = out.split("WARNING")[1].split("GitHub can")[0];
    expect(list).toContain(`serviceAccount:${COMPUTE} (roles/editor)`);
    expect(list).toContain(".2999@example.com (roles/viewer)");
    expect(list).toContain("roles/other, a custom role: look inside)");
    expect(list).not.toMatch(/quiz-|analytics-rollup|roles\/browser/);
  });

  it("says WRONG for each thing that isn't as it should be, and leaves it", async () => {
    const give = (policy: Policy, role: string, email: string) =>
      policy.bindings.push({ role, members: [`serviceAccount:${email}`] });
    const user = "roles/iam.serviceAccountUser";
    // All at once: none hides another.
    const messy = finished((c) => {
      c.databases[0].deleteProtectionState = "DELETE_PROTECTION_DISABLED";
      c.accounts[API].keys = [{}];
      c.accounts[BUILD].disabled = true;
      give(c.policy, "roles/viewer", API);
      give(c.policy, "roles/editor", BUILD);
      c.bucket!.meta.softDeletePolicy.retentionDurationSeconds = "604800";
      give(c.bucket!.policy, "roles/storage.objectViewer", BUILD);
      give(c.secret!.policy, "roles/secretmanager.secretAccessor", SITE);
      give(c.accounts[API].policy, user, SITE);
      give(c.accounts[BUILD].policy, user, COMPUTE);
      give(c.accounts[COMPUTE].policy, user, BUILD);
    });
    const all = await apply(messy);
    expect(wrong(all.out)).toEqual([
      "database quiz",
      "account quiz-api",
      "account quiz-build",
      "account quiz-api: project roles: more access than expected",
      "account quiz-build: project roles: more access than expected",
      "bucket gentryriggen-quiz-audio",
      "bucket gentryriggen-quiz-audio: who gets in: more access than expected",
      "secret QUIZ_OPENROUTER_KEY: who gets in: more access than expected",
      "account quiz-api: nobody else may use it",
      "account quiz-build: nobody else may use it",
      "quiz accounts: no use of any other account",
    ]);
    expect(all.code).toBe(1);
    expect(all.writes).toEqual([]);
  });

  it("calls anything made for GitHub WRONG, and never touches it", async () => {
    const login = (change: object) => ({
      ...before().pools.github[1],
      name: `${PROVIDERS}/x`,
      ...change,
    });
    const role = "projects/gentryriggen/roles/quizFunctionDeployer";
    const account = { policy: { bindings: [] } };
    const cases: Case[] = [
      ["account", (c) => (c.accounts[`quiz-deployer@${DOMAIN}`] = account)],
      [
        "account, switched off",
        (c) =>
          (c.accounts[`quiz-deployer@${DOMAIN}`] = {
            ...account,
            disabled: true,
          }),
      ],
      ["role", (c) => (c.roles[role] = {})],
      [
        "login by name",
        (c) =>
          c.pools.github.push(
            login({ name: `${PROVIDERS}/gentryriggen-com-quiz` })
          ),
      ],
      [
        "login by condition, in another pool",
        (c) =>
          (c.pools.other = [
            login({ attributeCondition: "a == 'x/Quiz-api.yml'" }),
          ]),
      ],
      [
        "login by mapping",
        (c) =>
          c.pools.github.push(
            login({ attributeMapping: { "attribute.quiz_workflow": "'x'" } })
          ),
      ],
    ];
    await expectAll(
      cases,
      async (change) => {
        const { code, out, writes } = await apply(finished(change));
        return { code, writes, wrong: wrong(out) };
      },
      {
        code: 1,
        writes: [],
        wrong: [
          "GitHub: no quiz-deployer, no role for it, no login naming the quiz",
        ],
      }
    );
    const gone = finished((c) => {
      c.roles[role] = { deleted: true };
      c.pools.github.push(login({ name: "x/quiz", state: "DELETED" }));
    });
    const none = finished((c) => (c.pools = {}));
    const fine = [gone, none].map((cloud) => run(cloud, "--check"));
    for (const { code } of await Promise.all(fine)) expect(code).toBe(0);
  });

  it("copes with the IAM API being off", async () => {
    const off = before();
    off.apis = off.apis.filter((a) => !a.startsWith("iam."));
    const [check, made] = await Promise.all([
      run(copyOf(off), "--check"),
      apply(off),
    ]);
    expect(check.out).not.toContain("STOPPED");
    expect(check.out).toContain("not known until the IAM API is on");
    expect(made.code).toBe(0);
    expect(grantsOf(off, API)).toEqual(grantsOf(applied, API));
  });

  it("warns when a GitHub login could already deploy or act as quiz-api", async () => {
    const trust = (c: Cloud, on: string, member: string, role: string) =>
      c.accounts[on].policy.bindings.push({ role, members: [member] });
    const wif = "roles/iam.workloadIdentityUser";
    const known = (change: (c: Cloud) => void) =>
      finished((c) => {
        trust(c, SITE, `${POOL}/attribute.repository/x`, wif);
        trust(c, ROLLUP.split(":")[1], `${POOL}/attribute.workflow/y`, wif);
        change(c);
      });
    const hold = (c: Cloud, role: string, member = `serviceAccount:${SITE}`) =>
      c.policy.bindings.push({ role, members: [member] });
    const ask = async (change: (c: Cloud) => void) => {
      const { code, out, writes } = await run(known(change), "--check");
      expect(writes).toEqual([]);
      const isLoud = out.includes("!!!");
      expect(code).toBe(isLoud ? 1 : 0);
      expect(out.includes("All OK")).toBe(!isLoud);
      expect(out.includes(`\nSet up, but ${UNSAFE}`)).toBe(isLoud);
      return out.slice(out.search(/github can sign/i));
    };
    const LOUD = "GITHUB CAN SIGN IN AS THESE";
    // Every role in the script's two lists, each held by a login or account of
    // its own, so that dropping one of them fails.
    const some = (prefix: string, names: string) =>
      names.split(" ").map((name) => `${prefix}${name}`);
    const risky = [
      ...some("roles/", "owner admin editor writer deploymentmanager.editor"),
      ...some("roles/firebase.", "admin developAdmin sdkAdminServiceAgent"),
      ...["cloudfunctions", "run"].flatMap((service) =>
        some(`roles/${service}.`, "admin editor developer sourceDeveloper")
      ),
      ...some("roles/cloudbuild.", "admin editor builds.editor builds.builder"),
      ...some("roles/resourcemanager.", "projectIamAdmin organizationAdmin"),
      ...some("roles/iam.", "admin securityAdmin serviceAccountUser"),
      ...some(
        "roles/iam.",
        "serviceAccountTokenCreator serviceAccountKeyAdmin"
      ),
      "projects/gentryriggen/roles/own",
      "organizations/1/roles/own",
    ];
    const harmless = [
      ...some("roles/", "viewer firebasehosting.admin run.viewer run.invoker"),
      ...some("roles/", "cloudbuild.builds.viewer iam.roleViewer"),
    ];
    const becoming = [
      ...some("roles/", "owner admin editor writer"),
      ...some("roles/iam.", "admin editor securityAdmin workloadIdentityUser"),
      ...some("roles/iam.serviceAccount", "Admin KeyAdmin TokenCreator User"),
      "projects/gentryriggen/roles/own",
      "organizations/1/roles/own",
    ];
    const notBecoming = some("roles/", "viewer iam.serviceAccountViewer");
    const [calm, all, hop, direct, become] = await Promise.all([
      ask((c) => {
        hold(c, "roles/firebasehosting.admin");
        hold(c, "roles/iam.securityReviewer");
        // Somebody else's Editor, with a name that only starts the same.
        hold(c, "roles/editor", `serviceAccount:${SITE}.example.com`);
      }),
      ask((c) =>
        [...risky, ...harmless].forEach((role, i) =>
          hold(c, role, `${POOL}/n/${i}.`)
        )
      ),
      ask((c) =>
        trust(
          c,
          COMPUTE,
          `serviceAccount:${SITE}`,
          "roles/iam.serviceAccountTokenCreator"
        )
      ),
      ask((c) => hold(c, "roles/run.admin", `${POOL}/*`)),
      ask((c) =>
        [...becoming, ...notBecoming].forEach((role, i) => {
          c.accounts[`n${i}.`] = { policy: { bindings: [] } };
          trust(c, `n${i}.`, `${POOL}/*`, role);
          hold(c, "roles/run.admin", `serviceAccount:n${i}.`);
        })
      ),
    ]);
    expect(calm).not.toContain(LOUD);
    expect(calm).toContain("No build triggers in global or us-central1.");
    expect(calm).toContain(`  ${SITE}: none`);
    expect(calm).toContain(`  analytics-rollup@${DOMAIN}: none`);
    expect(calm).toContain("key downloaded");
    expect(calm).toContain("regions other than global and us-central1");

    expect(all).toContain(LOUD);
    risky.forEach((role, i) => expect(all).toContain(`/n/${i}.: !! ${role}`));
    harmless.forEach((_, i) =>
      expect(all).toContain(`/n/${risky.length + i}.: none`)
    );
    becoming.forEach((_, i) =>
      expect(become).toContain(`  n${i}.: !! roles/run.admin`)
    );
    notBecoming.forEach((_, i) =>
      expect(become).not.toContain(`  n${becoming.length + i}.:`)
    );

    // Through another account, and with no account at all.
    expect(hop).toContain(`${COMPUTE}: !! roles/editor`);
    expect(direct).toContain(`${POOL}/*: !! roles/run.admin`);
  });

  it("isn't All OK while a build trigger could replace the quiz", async () => {
    const name = "projects/gentryriggen/locations/us-central1/x";
    const all: [string, string, object][] = [
      ["global", "a/site", { github: { owner: "a", name: "site" } }],
      ["global", "old", { triggerTemplate: { repoName: "old" } }],
      ["us-central1", name, { repositoryEventConfig: { repository: name } }],
      ["us-central1", "no repository named", { disabled: true }],
    ];
    const cloud = finished((c) => {
      c.triggers = { global: [], "us-central1": [] };
      all.forEach(([where, , more], i) =>
        c.triggers![where].push({ name: `t${i}`, ...more })
      );
      Object.assign(c.triggers.global[1], { name: "t\u001b[2J1\nAll OK." });
      const as = `projects/gentryriggen/serviceAccounts/${COMPUTE}`;
      Object.assign(c.triggers["us-central1"][0], { serviceAccount: as });
    });
    const unfinished = copyOf(cloud);
    unfinished.secret!.versions = [];
    const lost = (where: string) =>
      finished((c) => {
        c.fail = { [`triggers list --region=${where}`]: 99 };
      });
    const off = setUp((c) => {
      c.apis = c.apis.filter((a) => !a.startsWith("cloudbuild."));
    });
    const [found, both, set, quiet, ...failed] = await Promise.all([
      run(cloud, "--check"),
      run(unfinished, "--check"),
      apply(copyOf(cloud)),
      run(off, "--check"),
      run(lost("global"), "--check"),
      run(lost("us-central1"), "--check"),
    ]);
    all.forEach(([where, repo], i) =>
      expect(found.out).toContain(
        `\n  !! ${i === 1 ? "t[2J1All OK." : `t${i}`} (${where}): from ${repo}, runs as ${i === 2 ? COMPUTE : "the default account"}\n`
      )
    );
    expect(found.out).toContain(`\nSet up, but ${UNSAFE}`);
    expect(found.out).not.toContain("\nAll OK");
    expect(both.out).toContain("0 to apply, 1 for you, 0 to look into");
    expect(both.out).toContain(`\nAnd ${UNSAFE}`);
    expect([found.code, both.code, set.code]).toEqual([1, 1, 0]);
    expect(set.out).toContain("Nothing to change.");
    expect(set.writes).toEqual([]);
    expect(quiet.out).toContain("the Cloud Build API is off");
    expect(quiet.calls.some((c) => c.line.includes("triggers"))).toBe(false);
    for (const { code, out } of failed) {
      expect(code).toBe(1);
      expect(out).toContain("STOPPED");
      expect(out).not.toContain("All OK");
    }
  });

  it("proves the quiz database closed, or says it isn't", async () => {
    const ask = (change: (cloud: Cloud) => void) =>
      run(finished(change), "--check");
    const say = (code: number, body: string) =>
      ask((c) => (c.stranger = { code, body }));
    const [found, missing, off, broken, released, lost] = await Promise.all([
      say(200, "{}"),
      say(404, '{"error": {"message": "Document not found."}}'),
      say(403, '{"error": {"message": "Cloud Firestore API is disabled"}}'),
      say(503, ""),
      ask((c) =>
        c.releases.push({
          name: "projects/gentryriggen/releases/cloud.firestore/quiz",
          rulesetName: "projects/gentryriggen/rulesets/odd",
        })
      ),
      ask((c) => (c.rulesStatus = 500)),
    ]);
    for (const { out } of [found, missing])
      expect(out).toContain("ANYONE MAY BE ABLE TO READ THIS DATABASE");
    for (const { out } of [off, broken]) {
      expect(out).toContain("could not tell");
      expect(out).not.toContain("ANYONE MAY");
    }
    expect(released.out).toContain("rulesets/odd");
    expect(lost.out).toContain("STOPPED");
    for (const { code, out } of [found, missing, off, broken, released, lost]) {
      expect(code).toBe(1);
      expect(out).not.toContain("OK       database quiz: closed");
    }
  });

  it("isn't fooled by a refusal that isn't about this database", async () => {
    const refused = { code: 403, body: REFUSED.body };
    const [siteRules, appCheck] = await Promise.all([
      // The quiz database falls back on the site's rules: seasons is public.
      run(
        finished((c) => (c.strangerSeasons = { code: 404, body: "{}" })),
        "--check"
      ),
      // App Check refuses every stranger, on any database.
      run(
        finished((c) => (c.siteSeasons = refused)),
        "--check"
      ),
    ]);
    expect(siteRules.out).toContain("ANYONE MAY BE ABLE TO READ THIS DATABASE");
    expect(appCheck.out).toContain("could not tell: the site's database");
    for (const { code, out } of [siteRules, appCheck]) {
      expect(code).toBe(1);
      expect(out).not.toContain("OK       database quiz: closed");
    }
  });

  describe("the roll-up account", () => {
    it("gets the limited access first, and --apply never removes the old", () => {
      expect(first.writes.length).toBeGreaterThan(15);
      expect(first.writes.join("\n")).not.toMatch(/projects remove/);
      // At every moment, something lets the nightly job in.
      for (const { policy } of first.calls)
        if (policy) expect(rollupConditions(policy)).toContain("open");
      expect(rollupConditions(applied.policy).sort()).toEqual(["open", LIMIT]);
    });

    it("is locked only on its own command, once the limit is there", async () => {
      const cloud = setUp();
      const [early, unsure, locked] = await Promise.all([
        lock(before()),
        run(setUp(), "--lock-rollup", "yes\n"),
        lock(cloud),
      ]);
      expect(early.out).toContain("Run --apply first");
      expect(unsure.out).toContain("does NOT prove");
      for (const { code, writes } of [early, unsure]) {
        expect(writes).toEqual([]);
        expect(code).toBe(1);
      }
      expect(locked.code).toBe(0);
      expect(locked.writes).toHaveLength(1);
      expect(rollupConditions(cloud.policy)).toEqual([LIMIT]);
      expect((await lock(cloud)).writes).toEqual([]);
    });

    it("prints the way back, also when the removal fails", async () => {
      const undo = `gcloud projects add-iam-policy-binding gentryriggen --member=${ROLLUP} --role=roles/datastore.user --condition=None`;
      const [good, bad] = await Promise.all([
        lock(setUp()),
        lock(setUp((c) => (c.fail = { "projects remove-iam": 1 }))),
      ]);
      expect(good.out.split("Done.")[1]).toContain(undo);
      expect(bad.code).toBe(1);
      expect(bad.out.split("STOPPED")[1]).toContain(undo);
    });

    it("looks again after the removal, and doesn't say Done if it's off", async () => {
      const cloud = setUp();
      cloud.meanwhile = [
        "projects remove-iam",
        (c) =>
          c.policy.bindings.push({
            role: "roles/datastore.user",
            members: [ROLLUP],
          }),
      ];
      const { code, out } = await lock(cloud);
      expect(code).toBe(1);
      expect(out).toContain("isn't as expected now: both");
      expect(out.split("STOPPED")[1]).toContain("gcloud projects add-iam");
      expect(out).not.toContain("Done.");
    });

    it("is left alone when it is not as expected", async () => {
      const cases: [string, Binding[]][] = [
        ["no role", []],
        [
          "another role",
          [{ role: "roles/datastore.owner", members: [ROLLUP] }],
        ],
        [
          "two roles",
          [
            { role: "roles/datastore.user", members: [ROLLUP] },
            { role: "roles/viewer", members: [ROLLUP] },
          ],
        ],
        [
          "a condition of its own",
          [
            {
              role: "roles/datastore.user",
              members: [ROLLUP],
              condition: { expression: "request.time < x", title: "t" },
            },
          ],
        ],
      ];
      await expectAll(
        cases.map(([name, bindings]) => [
          name,
          (c) => {
            c.policy.bindings = c.policy.bindings
              .filter((b) => !b.members.includes(ROLLUP))
              .concat(bindings);
          },
        ]),
        async (change) => {
          const [a, l] = [
            await apply(setUp(change)),
            await lock(setUp(change)),
          ];
          return {
            said: a.out.includes("WRONG    roll-up account"),
            codes: [a.code, l.code],
            writes: [...a.writes, ...l.writes],
          };
        },
        { said: true, codes: [1, 1], writes: [] }
      );
    });
  });
});
