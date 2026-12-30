// A pretend `gcloud` and `curl` for the tests beside this folder: enough of each
// command cloud-setup.sh and deploy.sh use, over an object in memory. It never touches the network.
// Anything it doesn't know is an error, so a new call in the script fails the
// tests. The commands themselves are a few lines of bash that ask a local
// server in the test's own process: starting Node for each took most of the
// tests' time.
import {
  chmodSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createServer, type AddressInfo } from "node:net";
import { join } from "node:path";

export interface Binding {
  role: string;
  members: string[];
  condition?: { expression: string; title: string };
}
export interface Policy {
  bindings: Binding[];
}
export interface Provider {
  name: string;
  state: string;
  attributeCondition: string;
  attributeMapping: Record<string, string>;
  disabled?: boolean;
  oidc?: { issuerUri: string; [more: string]: unknown };
}
export interface Cloud {
  /** Commands holding one of these are refused, this many times. */
  fail: Record<string, number>;
  /** What a stranger reading the quiz database is told. */
  stranger: { code: number; body: string };
  /** The same for seasons/plane, there and in the site's database. */
  strangerSeasons?: { code: number; body: string };
  siteSeasons?: { code: number; body: string };
  apis: string[];
  policy: Policy;
  databases: Record<string, string>[];
  releases: { name: string; rulesetName: string }[];
  rulesStatus: number;
  bucket: null | { meta: BucketMeta; policy: Policy };
  secret: null | { policy: Policy; versions: { state: string }[] };
  accounts: Record<
    string,
    { policy: Policy; keys?: unknown[]; disabled?: boolean }
  >;
  roles: Record<
    string,
    { permissions?: string[]; stage?: string; deleted?: boolean }
  >;
  pools: Record<string, Provider[]>;
  /** Cloud Build triggers, by region. */
  triggers?: Record<string, object[]>;
  /** What somebody else does right after the first call holding this text. */
  meanwhile?: [string, (cloud: Cloud) => void];
  /** What `gcloud config` says. */
  config?: { project?: string };
  functions?: LiveFunction[];
  /** Signed in as quiz-deployer: all it may do. Left out: the owner. */
  may?: string[];
  /** What a stranger asking the function is told, in turn; the last one stays. */
  kids?: number[];
  /** The upload fails, and gcloud says where it was sending to. */
  uploadFails?: boolean;
  /** The files of each deploy, by path, as they were when it was asked for. */
  uploads?: Record<string, string>[];
}
export interface LiveFunction {
  name: string;
  updateTime: string;
  state?: string;
  labels?: Record<string, string>;
  serviceConfig: {
    serviceAccountEmail: string;
    allTrafficOnLatestRevision?: boolean;
  };
  buildConfig: { serviceAccount?: string };
}
interface BucketMeta {
  name: string;
  location: string;
  iamConfiguration: {
    publicAccessPrevention: string;
    uniformBucketLevelAccess?: { enabled: boolean };
  };
  softDeletePolicy: { retentionDurationSeconds: string };
  lifecycle?: unknown;
}
export interface Call {
  line: string;
  mutates: boolean;
  /** The project's policy just after a change. */
  policy?: Policy;
}

class Refused extends Error {}
const refuse = (message: string): never => {
  throw new Refused(message);
};
const PROJECT = "gentryriggen";
const DOMAIN = `${PROJECT}.iam.gserviceaccount.com`;
const POOLS = "projects/123/locations/global/workloadIdentityPools";
const FUNCTION_URL = `https://us-central1-${PROJECT}.cloudfunctions.net/quiz/kids`;
const SIGNED =
  "https://storage.googleapis.com/gcf-v2-uploads-123.us-central1/a.zip?GoogleAccessId=x&Expires=1&Signature=sEcReT%2B";
const DONE = Symbol("changed");

/** What one command prints; it may change `cloud`. */
function answer(cloud: Cloud, tool: string, args: string[], stdin: string) {
  const line = `${tool} ${args.join(" ")}`;
  for (const text of Object.keys(cloud.fail))
    if (line.includes(text) && cloud.fail[text]-- > 0)
      refuse(`(403) PERMISSION_DENIED: ${text}`);
  const needs = (api: string) =>
    cloud.apis.includes(`${api}.googleapis.com`) ||
    refuse(`SERVICE_DISABLED: ${api}`);
  return tool === "curl"
    ? curl(cloud, args, stdin, needs)
    : gcloud(cloud, args, needs);
}

function curl(
  cloud: Cloud,
  args: string[],
  stdin: string,
  needs: (api: string) => unknown
) {
  const url = args.find((a) => a.startsWith("https://"));
  const reply = (code: number, body: string) => {
    writeFileSync(args[args.indexOf("-o") + 1], body);
    return String(code);
  };
  if (args.includes("-X") || args.some((a) => a.startsWith("--data")))
    refuse("the script should never send anything by curl");
  if (args.some((a) => a.includes("fake-token"))) refuse("token in the open");
  if (url === FUNCTION_URL) {
    if (stdin) refuse("a stranger has no token");
    const codes = (cloud.kids ??= [401]);
    return reply(codes.length > 1 ? codes.shift()! : codes[0], "");
  }
  const docs = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases`;
  const asked = {
    [`${docs}/quiz/documents/closed-check/none`]: cloud.stranger,
    [`${docs}/quiz/documents/seasons/plane`]:
      cloud.strangerSeasons ?? cloud.stranger,
    [`${docs}/(default)/documents/seasons/plane`]: cloud.siteSeasons ?? {
      code: 200,
      body: "{}",
    },
  }[url ?? ""];
  if (asked) {
    if (stdin) refuse("a stranger has no token");
    return reply(asked.code, asked.body);
  }
  if (
    url ===
    `https://firebaserules.googleapis.com/v1/projects/${PROJECT}/releases?pageSize=100`
  ) {
    needs("firebaserules");
    if (!stdin.includes("Authorization: Bearer fake-token")) refuse("no token");
    return reply(
      cloud.rulesStatus,
      JSON.stringify({ releases: cloud.releases })
    );
  }
  return refuse(`unknown curl: ${url}`);
}

function gcloud(cloud: Cloud, args: string[], needs: (api: string) => unknown) {
  const flag = (name: string) => {
    const found = args.find(
      (a) => a === `--${name}` || a.startsWith(`--${name}=`)
    );
    return found?.includes("=") ? found.slice(found.indexOf("=") + 1) : found;
  };
  const words = args.filter((a) => !a.startsWith("--"));
  const is = (path: string) => `${words.join(" ")} `.startsWith(`${path} `);
  if (is("config get-value project")) return cloud.config?.project ?? "";
  if (flag("project") !== PROJECT) refuse("no --project");
  if (is("auth print-access-token")) return "fake-token";

  // What each command asks Google for, read from gcloud's own source.
  const may = (...needed: string[]) => {
    const missing = needed.filter((p) => cloud.may && !cloud.may.includes(p));
    if (missing.length > 0)
      refuse(`ResponseError: status=[403], message=[needs ${missing}]`);
  };
  const live = () =>
    (cloud.functions ??= []).find(({ name }) =>
      name.endsWith(`/functions/${words[2]}`)
    );
  if (is("functions describe") && flag("region")) {
    needs("cloudfunctions");
    may("cloudfunctions.functions.get");
    return live() ?? refuse("ResponseError: status=[404], code=[Not Found]");
  }
  if (is("functions deploy")) {
    const accounts = [
      flag("run-service-account") ?? "",
      flag("build-service-account")?.split("/").pop() ?? "",
    ];
    may(
      "cloudfunctions.functions.get",
      "cloudfunctions.functions.sourceCodeSet",
      `cloudfunctions.functions.${live() ? "update" : "create"}`,
      "cloudfunctions.operations.get",
      "resourcemanager.projects.get",
      "serviceusage.services.get",
      ...accounts.map((email) => `actAs ${email}`)
    );
    if (cloud.uploadFails)
      refuse(`Failed to upload to signed url: ${SIGNED}. Status: [500]`);
    (cloud.uploads ??= []).push(filesIn(flag("source") ?? ""));
    const [key, value] = (flag("update-labels") ?? "").split("=");
    const made = {
      name: `projects/${PROJECT}/locations/${flag("region")}/functions/${words[2]}`,
      updateTime: "2027-02-03T04:05:06Z",
      state: "ACTIVE",
      labels: { ...live()?.labels, [key]: value },
      serviceConfig: {
        serviceAccountEmail: accounts[0],
        allTrafficOnLatestRevision: true,
      },
      buildConfig: { serviceAccount: flag("build-service-account") },
    };
    cloud.functions = cloud.functions!.filter((f) => f !== live());
    cloud.functions.push(made);
    return DONE;
  }
  if (cloud.may) refuse(`quiz-deployer may not: ${args.join(" ")}`);

  const verb = words.find((w) => /iam-policy/.test(w));
  if (verb) return policyCommand(cloud, verb, words, flag, needs);

  if (is("projects describe"))
    return {
      projectId: words[2],
      lifecycleState: "ACTIVE",
      projectNumber: "123",
    };
  if (is("services list"))
    return cloud.apis.map((name) => ({ config: { name } }));
  if (is("services enable")) {
    cloud.apis.push(...words.slice(2));
    return DONE;
  }

  // The harmless reads tried after an API is switched on.
  if (is("functions list") && flag("regions"))
    return needs("cloudfunctions") && (cloud.functions ?? []);
  if (is("run services list") && flag("region")) return needs("run") && [];
  if (is("builds triggers list"))
    return (
      needs("cloudbuild") &&
      (cloud.triggers?.[flag("region") ?? refuse("no --region")] ?? [])
    );
  if (is("builds list") && flag("region")) return needs("cloudbuild") && [];
  if (is("artifacts repositories list") && flag("location"))
    return needs("artifactregistry") && [];
  if (is("logging logs list")) return needs("logging") && [];

  if (is("firestore databases list"))
    return needs("firestore") && cloud.databases;
  if (is("firestore databases create")) {
    needs("firestore");
    cloud.databases.push({
      name: `projects/${PROJECT}/databases/${flag("database")}`,
      type: flag("type") === "firestore-native" ? "FIRESTORE_NATIVE" : "?",
      locationId: flag("location") ?? "",
      deleteProtectionState: `DELETE_PROTECTION_${flag("delete-protection") ? "ENABLED" : "DISABLED"}`,
    });
    return DONE;
  }

  if (is("storage buckets list"))
    return cloud.bucket ? [cloud.bucket.meta] : [];
  if (is("storage buckets create")) {
    cloud.bucket = newBucket(words[3].replace("gs://", ""), flag);
    return DONE;
  }

  if (is("secrets")) needs("secretmanager");
  if (is("secrets list"))
    return cloud.secret
      ? [{ name: "projects/123/secrets/QUIZ_OPENROUTER_KEY" }]
      : [];
  if (is("secrets versions list")) return cloud.secret!.versions;
  if (is("secrets create")) {
    cloud.secret = { policy: { bindings: [] }, versions: [] };
    return DONE;
  }

  if (is("iam")) needs("iam");
  if (is("iam service-accounts keys list"))
    return cloud.accounts[flag("iam-account") ?? ""].keys ?? [];
  if (is("iam service-accounts list"))
    return Object.entries(cloud.accounts).map(([email, { disabled }]) => ({
      email,
      ...(disabled && { disabled }),
    }));
  if (is("iam service-accounts describe"))
    return cloud.accounts[words[3]] ? { email: words[3] } : refuse("NOT_FOUND");
  if (is("iam service-accounts create")) {
    cloud.accounts[`${words[3]}@${DOMAIN}`] = { policy: { bindings: [] } };
    return DONE;
  }

  const role = `projects/${PROJECT}/roles/${words[3]}`;
  if (is("iam roles describe") && cloud.roles[role]) {
    const { permissions, ...rest } = cloud.roles[role];
    return { name: role, includedPermissions: permissions, ...rest };
  }
  if (is("iam roles create")) {
    if (cloud.roles[role]) refuse("ALREADY_EXISTS");
    // Google hands them back in an order of its own.
    const permissions = (flag("permissions") ?? "").split(",").reverse();
    cloud.roles[role] = { permissions, stage: flag("stage") };
    return DONE;
  }
  if (is("iam roles list"))
    return Object.entries(cloud.roles)
      .filter(([, { deleted }]) => !deleted || flag("show-deleted"))
      .map(([name, { deleted }]) => ({ name, deleted }));
  if (is("iam workload-identity-pools list"))
    return Object.keys(cloud.pools).map((id) => ({
      name: `${POOLS}/${id}`,
      state: "ACTIVE",
    }));
  if (is("iam workload-identity-pools providers create-oidc")) {
    const pool = flag("workload-identity-pool") ?? "";
    cloud.pools[pool].push({
      name: `${POOLS}/${pool}/providers/${words[4]}`,
      state: "ACTIVE",
      oidc: { issuerUri: flag("issuer-uri") ?? "" },
      attributeCondition: flag("attribute-condition") ?? "",
      attributeMapping: Object.fromEntries(
        (flag("attribute-mapping") ?? "")
          .split(",")
          .map((pair) => pair.split(/=(.*)/).slice(0, 2))
      ),
    });
    return DONE;
  }
  if (is("iam workload-identity-pools providers list")) {
    const pool = flag("workload-identity-pool") ?? "";
    if (pool.endsWith(".system.id.goog"))
      return refuse(
        "INVALID_ARGUMENT: RPC Method ListWorkloadIdentityPoolProviders is not supported"
      );
    return cloud.pools[pool].filter(
      ({ state }) => state !== "DELETED" || flag("show-deleted")
    );
  }
  return refuse(`unknown gcloud: ${args.join(" ")}`);
}

const filesIn = (dir: string): Record<string, string> =>
  Object.fromEntries(
    (readdirSync(dir, { recursive: true }) as string[])
      .filter((path) => statSync(join(dir, path)).isFile())
      .map((path) => [path, readFileSync(join(dir, path), "utf8")])
  );

type Flag = (name: string) => string | undefined;

function policyCommand(
  cloud: Cloud,
  verb: string,
  words: string[],
  flag: Flag,
  needs: (api: string) => unknown
) {
  if (words[0] === "secrets") needs("secretmanager");
  const policy = {
    projects: cloud.policy,
    storage: cloud.bucket?.policy,
    secrets: cloud.secret?.policy,
    iam: cloud.accounts[words[3]]?.policy,
  }[words[0]];
  if (!policy) return refuse("NOT_FOUND");
  if (verb === "get-iam-policy") return policy;

  const role = flag("role") ?? "";
  const member = flag("member") ?? "";
  const text = flag("condition");
  if (!text) refuse("the policy may hold conditions: --condition is needed");
  const parts = /^expression=(.*),title=(.*)$/.exec(text ?? "");
  if (!parts && text !== "None") refuse(`bad condition ${text}`);
  const condition = parts
    ? { expression: parts[1], title: parts[2] }
    : undefined;
  const found = policy.bindings.find(
    (b) => b.role === role && b.condition?.expression === condition?.expression
  );
  if (verb === "add-iam-policy-binding") {
    const email = member.replace(/^serviceAccount:/, "");
    if (email !== member && !cloud.accounts[email]) refuse("no such member");
    if (role.startsWith("projects/") && !cloud.roles[role]) refuse("no role");
    if (found) found.members.push(member);
    else policy.bindings.push({ role, members: [member], condition });
    return DONE;
  }
  if (!found?.members.includes(member)) return refuse("no such binding");
  found.members = found.members.filter((m) => m !== member);
  policy.bindings = policy.bindings.filter((b) => b.members.length > 0);
  return DONE;
}

function newBucket(name: string, flag: Flag) {
  const everyone = [`projectEditor:${PROJECT}`, `projectOwner:${PROJECT}`];
  return {
    meta: {
      name,
      location: flag("location") ?? "",
      iamConfiguration: {
        publicAccessPrevention: flag("public-access-prevention")
          ? "enforced"
          : "inherited",
        uniformBucketLevelAccess: {
          enabled: Boolean(flag("uniform-bucket-level-access")),
        },
      },
      softDeletePolicy: {
        retentionDurationSeconds: flag("soft-delete-duration") ?? "604800",
      },
      lifecycle: JSON.parse(readFileSync(flag("lifecycle-file") ?? "", "utf8")),
    },
    // What Google gives a new bucket.
    policy: {
      bindings: [
        { role: "roles/storage.legacyBucketOwner", members: [...everyone] },
        {
          role: "roles/storage.legacyBucketReader",
          members: [`projectViewer:${PROJECT}`],
        },
        { role: "roles/storage.legacyObjectOwner", members: [...everyone] },
      ],
    },
  };
}

/** Sends its name, arguments and (curl only) stdin; says or fails as told. */
const command = (tool: string, port: number) => `#!/bin/bash
input=""
case " $* " in *" -K - "*) IFS= read -r -d '' input ;; esac
exec 3<>/dev/tcp/127.0.0.1/${port} || exit 99
printf '%s\\0' "$#" "$QUIZ_FAKE_PROJECT" ${tool} "$input" "$@" >&3
reply=$(cat <&3 && printf .) || exit 98
reply=\${reply%.}
code=\${reply%%$'\\n'*}
[ "$code" = 0 ] || { printf '%s\\n' "\${reply#*$'\\n'}" >&2; exit "\${code:-97}"; }
printf '%s' "\${reply#*$'\\n'}"
`;

/** Puts `gcloud` and `curl` in `dir`, answering from the projects it is given. */
export async function startFakeCloud(dir: string) {
  const projects = new Map<string, { cloud: Cloud; calls: Call[] }>();
  const server = createServer((socket) => {
    let text = "";
    socket.setEncoding("utf8");
    socket.on("error", () => {});
    socket.on("data", (chunk) => {
      text += chunk;
      const [count, id, tool, stdin, ...args] = text.split("\0");
      if (args.length <= Number(count) || !text.includes("\0")) return;
      args.pop();
      const { cloud, calls } = projects.get(id)!;
      let mutates = false;
      let reply: string;
      try {
        const out = answer(cloud, tool, args, stdin);
        mutates = out === DONE;
        reply = `0\n${mutates ? "" : typeof out === "string" ? out : JSON.stringify(out)}`;
      } catch (error) {
        reply = `1\nERROR: ${(error as Error).message}\n`;
      }
      const policy = mutates ? copyOf(cloud.policy) : undefined;
      const line = `${tool} ${args.join(" ")}`;
      calls.push({ line, mutates, policy });
      if (cloud.meanwhile && line.includes(cloud.meanwhile[0])) {
        const [, change] = cloud.meanwhile;
        delete cloud.meanwhile;
        change(cloud);
      }
      socket.end(reply);
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as AddressInfo;
  for (const tool of ["gcloud", "curl"]) {
    writeFileSync(join(dir, tool), command(tool, port));
    chmodSync(join(dir, tool), 0o755);
  }
  return {
    /** Registers a project; pass the id on as QUIZ_FAKE_PROJECT. */
    add(cloud: Cloud) {
      const id = String(projects.size + 1);
      const calls: Call[] = [];
      projects.set(id, { cloud, calls });
      return { id, calls };
    },
    stop: () => new Promise((done) => server.close(done)),
  };
}

export const copyOf = <T>(value: T): T => JSON.parse(JSON.stringify(value));
