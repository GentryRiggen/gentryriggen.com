#!/usr/bin/env bash
#
# The quiz's corner of the live Google Cloud project: its own database, bucket,
# secret and three service accounts, and a fence around the Hardpoint roll-up.
# Run it in Cloud Shell, signed in as the project owner. Start with --check.
#
#   cloud-setup.sh --check         only reads; says OK, MISSING or WRONG for each item
#   cloud-setup.sh --apply         lists its changes, asks for "yes", makes them, checks
#   cloud-setup.sh --lock-rollup   removes the roll-up account's old, wide access
#
# Safe to run twice. It adds what is missing and changes nothing that is there,
# but for two things: project Editors and Viewers are taken off the new bucket,
# and --lock-rollup. It never reads, prints or asks for the OpenRouter key.
# Google's speech service is left out: nothing here turns it on.
#
# A change to the function on main goes live by itself, once its tests pass:
# .github/workflows/quiz-deploy.yml signs in to Google as quiz-deployer and runs
# deploy.sh beside this file. Nothing else on GitHub can sign in as quiz-deployer,
# and it holds no key that could be copied.
#
# WHAT quiz-deployer CAN REACH. The owner has accepted this: whoever can change main
# can, through that workflow,
#   * run any code as quiz-api, and so read the recordings, the quiz database and the
#     OpenRouter key;
#   * replace ANY function already in this project with code that runs as quiz-api,
#     and read the settings of every function (IAM can't narrow this to one);
#   * perhaps have such a function woken by changes in the site's own database, or by
#     new sign-ins, and so be handed what was written: players' saves, emails. Google
#     documents no permission that rules this out;
#   * run any code as quiz-build, and so read every function's source and write to
#     every container image store in the project.
# It can't make or delete a function, change who may do what or call what, touch
# security rules, or act as any account but those two. The first deploy, and letting
# the game call the function, are the owner's, by hand.
#
# If anything else GitHub uses may be able to replace the function, --check says so
# and never ends with "All OK". --apply doesn't look at that.

set -euo pipefail
export CLOUDSDK_CORE_DISABLE_PROMPTS=1 CLOUDSDK_CORE_SHOULD_PROMPT_TO_ENABLE_API=false

readonly PROJECT=gentryriggen
readonly REGION=us-central1
readonly FUNCTION=quiz
readonly DATABASE=quiz
# "nam5" is the US multi-region. It matches the US bucket, has a copy beside the
# function in us-central1, and survives losing a region. It can never be changed.
readonly DB_LOCATION=nam5
readonly BUCKET=gentryriggen-quiz-audio
readonly SECRET=QUIZ_OPENROUTER_KEY
readonly SA_DOMAIN="$PROJECT.iam.gserviceaccount.com"
readonly API_SA="quiz-api@$SA_DOMAIN"
readonly BUILD_SA="quiz-build@$SA_DOMAIN"
readonly DEPLOYER_SA="quiz-deployer@$SA_DOMAIN"
readonly ROLLUP="serviceAccount:analytics-rollup@$SA_DOMAIN"

# The one GitHub login. REPO_ID is what GitHub calls the repository whatever its name.
readonly REPO=GentryRiggen/gentryriggen.com
readonly REPO_ID=27284395
readonly WORKFLOW=.github/workflows/quiz-deploy.yml
readonly ISSUER=https://token.actions.githubusercontent.com
readonly ROLLUP_PROVIDER=gentryriggen-com-rollup
readonly PROVIDER=gentryriggen-com-quiz

# What `gcloud functions deploy` (591.0.0) calls for deploy.sh's command on a function
# that exists, read from gcloud's own source, and nothing else: get it, make an upload
# address (sourceCodeSet), update it, follow the operation, look up the project's
# number, and see that three APIs are on. No create, so GitHub can't make a function;
# no delete, no list, no sourceCodeGet, and no setIamPolicy of any kind.
readonly DEPLOY_ROLE=quizFunctionDeployer
readonly DEPLOY_PERMISSIONS=cloudfunctions.functions.get,cloudfunctions.functions.sourceCodeSet,cloudfunctions.functions.update,cloudfunctions.operations.get,resourcemanager.projects.get,serviceusage.services.get

# The expression Google documents for limiting a role to one Firestore database.
readonly QUIZ_ONLY="expression=resource.name==\"projects/$PROJECT/databases/$DATABASE\",title=quiz-database-only"
readonly DEFAULT_ONLY="expression=resource.name==\"projects/$PROJECT/databases/(default)\",title=default-database-only"

# From Google's page on custom build accounts: only the buckets that hold
# function source. Artifact Registry has no such condition to offer.
readonly SOURCE_ONLY='expression=resource.type == "storage.googleapis.com/Object" && (resource.name.startsWith("projects/_/buckets/gcf-v2-sources-") || resource.name.startsWith("projects/_/buckets/gcf-v2-uploads-") || resource.name.startsWith("projects/_/buckets/run-sources-")),title=function-source-only'

# Each API, and a harmless read to try until a newly switched-on one answers. The
# first six are what a 2nd gen web function is built from and runs on;
# sts and iamcredentials are what lend an account to GitHub, and to you for the
# proofs at the end.
readonly APIS="cloudfunctions functions list --regions=$REGION
run run services list --region=$REGION
cloudbuild builds list --region=$REGION --limit=1
artifactregistry artifacts repositories list --location=$REGION
logging logging logs list --limit=1
storage storage buckets list
firestore firestore databases list
firebaserules
secretmanager secrets list
iam iam service-accounts list
iamcredentials
sts
serviceusage
cloudresourcemanager"

# Roles that, held on the whole project, can deploy a function or act as
# quiz-api, straight away or by giving themselves more. The usual ones, not all.
readonly CAN_DEPLOY='^roles/(owner|admin|editor|writer|firebase\.(admin|developAdmin|sdkAdminServiceAgent)|(cloudfunctions|run)\.(admin|editor|developer|sourceDeveloper)|cloudbuild\.((builds\.)?editor|admin|builds\.builder)|deploymentmanager\.editor|resourcemanager\..*[aA]dmin|iam\.(?!.*([vV]iewer|[rR]eviewer)).*)$|^(projects|organizations)/'
# Roles on one account that let their holder become it. With serviceAccountUser alone
# it takes a job to attach the account to, so that one may say too much.
readonly CAN_BECOME='^roles/(owner|admin|editor|writer|iam\.(admin|editor|securityAdmin|workloadIdentityUser|serviceAccount(Admin|KeyAdmin|TokenCreator|User)))$|^(projects|organizations)/'

PHASE=look # "write" only between a typed yes and the last change
TRIES=1    # once changes begin, how often to try what Google may not know about yet
PLAN="" TODO=0 BY_HAND=0 STUCK=0 UNDO="" GITHUB_IN=no
POLICY="" ENABLED="" ACCOUNTS="[]" NUMBER="" POOL="" TRUST=""
DATABASE_MADE=no BUCKET_POLICY="{}" SECRET_POLICY="{}"
TMP=$(mktemp -d)
readonly WAIT=${QUIZ_SETUP_WAIT:-15} # seconds; the tests set 0
trap 'rm -rf "$TMP"' EXIT

usage() { sed -n '3,12p' "$0" | sed 's/^# \{0,1\}//'; }
die() {
  printf '\nSTOPPED: %s\n' "$*" >&2
  [ -z "$UNDO" ] || printf 'If the Hardpoint roll-up fails now, this gives it back its old access:\n  %s\n' "$UNDO" >&2
  exit 1
}

# A new API, account or role takes a minute or more to be known everywhere, so
# once changes have begun this keeps trying for about 3 minutes.
patiently() {
  local n=1
  until "$@" 2>"$TMP/err"; do
    if [ "$n" -ge "$TRIES" ]; then cat "$TMP/err" >&2; return 1; fi
    [ "$n" != 1 ] || echo '    (waiting for Google to catch up, 3 minutes at most)' >&2
    n=$((n + 1))
    [ "$WAIT" = 0 ] || sleep "$WAIT"
  done
}

# ---- Reading. A read that fails stops the script: it is never "missing". ----

# look GCLOUD-ARGS...: the answer as JSON. pick JSON JQ-ARGS...: a part of it.
# Whole policies and roles only ever travel through pipes: Linux refuses a
# program argument over 128 KB.
look() {
  local out
  case " $* " in
    *" list "* | *" describe "* | *" get-iam-policy "*) ;;
    *) die "bug: look was given something that isn't a read: $*" ;;
  esac
  out=$(patiently gcloud "$@" --project="$PROJECT" --format=json) ||
    die "couldn't read this, so nothing is assumed about it: gcloud $*"
  pick "$out" -e 'type == "array" or type == "object"' >/dev/null 2>&1 ||
    die "didn't understand the answer to: gcloud $*"
  printf '%s\n' "$out"
}
pick() { printf '%s' "$1" | jq "${@:2}"; }

# Every security rules release, into $TMP/releases. gcloud has no command for
# them. The token goes in by stdin, so it is never in the process list.
read_releases() {
  local token code
  token=$(gcloud auth print-access-token --project="$PROJECT") || return 1
  code=$(printf 'header = "Authorization: Bearer %s"\n' "$token" |
    curl -sS -K - -H "x-goog-user-project: $PROJECT" -o "$TMP/releases" -w '%{http_code}' \
      "https://firebaserules.googleapis.com/v1/projects/$PROJECT/releases?pageSize=100") || return 1
  [ "$code" = 200 ] || { echo "HTTP $code from the security rules service" >&2; return 1; }
}

api_on() { pick "$ENABLED" -e --arg a "$1.googleapis.com" 'index($a) != null' >/dev/null; }
has_account() { pick "$ACCOUNTS" -e --arg e "$1" 'any(.[]; .email == $e)' >/dev/null; }

# ---- Writing. Every change goes through here, and only after the typed yes. ----

change() {
  local how=""
  [ "$PHASE" = write ] || die "bug: tried to change something while only looking: $*"
  case "$*" in *add-iam-policy-binding*) how=patiently ;; esac # the account may be new
  printf '    gcloud %s\n' "$*"
  $how gcloud "$@" --project="$PROJECT" >/dev/null ||
    die "that change failed, and nothing after it was made. Run --check, then the same command again."
}

# ---- Saying what was found. fix() plans a change, or makes a planned one. ----

say() { [ "$PHASE" = write ] || printf "$@"; } # while writing, only the changes are shown
ok() { say 'OK       %s\n' "$1"; }
missing() { say 'MISSING  %s\n           expected: %s\n' "$1" "$2"; }
wrong() { say 'WRONG    %s\n           expected: %s\n           found:    %s\n' "$1" "$2" "$3"; }
stuck() { wrong "$@"; say "           This script won't touch it: look into it by hand.\n"; STUCK=$((STUCK + 1)); }
none() { if [ -z "$2" ]; then ok "$1"; else stuck "$1" none "$2"; fi; } # LABEL FOUND
judge() { if [ "$2" = "$3" ]; then ok "$1 ($3)"; else stuck "$@"; fi; } # LABEL EXPECTED FOUND
by_hand() { say '           Your step: %s\n' "$1"; BY_HAND=$((BY_HAND + 1)); }

lacks() { missing "$1" "$2"; fix "${@:3}"; } # LABEL EXPECTED, then as for fix

fix() { # WHAT GCLOUD-ARGS...
  if [ "$PHASE" = look ]; then
    TODO=$((TODO + 1))
    PLAN="$PLAN  - $1
"
  else
    # Something that changed since the list was agreed to is not agreed to.
    # No pipe: grep leaves as soon as it has found it, and pipefail calls that a no.
    grep -Fxq -- "  - $1" <<<"$PLAN" || die "this wasn't on the list you agreed to: $1"
    printf '  %s\n' "$1"
    change "${@:2}"
  fi
}

# access LABEL POLICY WANT COMMAND...: who may use a thing that is ours alone.
# WANT is [[role, member, condition], ...]. Gaps are filled; extras are reported.
want() { jq -cn '$ARGS.positional as $a | [range(0; $a | length; 3) as $i | $a[$i:$i + 3]]' --args "$@"; }
flat() {
  jq -c '[.bindings[]? | . as $b | .members[]
    | [$b.role, ., (if $b.condition then "expression=\($b.condition.expression),title=\($b.condition.title)" else "None" end)]]'
}
access() {
  local label=$1 have extra gaps role member condition
  have=$(printf '%s' "$2" | flat)
  extra=$(pick "$have" -c --argjson w "$3" '. - $w')
  gaps=$(pick "$have" -r --argjson w "$3" '($w - .)[] | join("\t")')
  shift 3
  [ "$extra" = "[]" ] || stuck "$label: more access than expected" "nothing else" "$extra"
  [ "$extra$gaps" != "[]" ] || ok "$label"
  while IFS=$'\t' read -r role member condition <&3; do
    [ -n "$role" ] || continue
    lacks "$label" "$member has $role, condition: $condition" "$label: give $member $role, condition: $condition" \
      "$@" --member="$member" --role="$role" --condition="$condition"
  done 3<<<"$gaps"
}

# ---- The items ----

check_project() {
  local found
  command -v gcloud >/dev/null && command -v jq >/dev/null && command -v curl >/dev/null ||
    die "this needs gcloud, jq and curl: run it in Cloud Shell"
  found=$(look projects describe "$PROJECT") || exit 1
  [ "$(pick "$found" -r '"\(.projectId) \(.lifecycleState)"')" = "$PROJECT ACTIVE" ] ||
    die "that isn't the live project $PROJECT"
  NUMBER=$(pick "$found" -er '.projectNumber | tostring | select(test("^[0-9]+$"))') || die "couldn't read the project's number"
}

read_project() {
  POLICY=$(look projects get-iam-policy "$PROJECT") || exit 1
  ENABLED=$(look services list --enabled) || exit 1
  ENABLED=$(pick "$ENABLED" -c '[.[].config.name]')
  if api_on iam; then ACCOUNTS=$(look iam service-accounts list) || exit 1; fi
}

ensure_apis() {
  local api try off=""
  while read -r api _; do api_on "$api" || off="$off $api.googleapis.com"; done <<<"$APIS"
  if [ -z "$off" ]; then ok "APIs"; return 0; fi
  # shellcheck disable=SC2086 # lists of words on purpose, here and below
  lacks "APIs" "on:$off" "turn on APIs:$off" services enable $off
  [ "$PHASE" = write ] || return 0
  while read -r api try <&3; do
    case $off in *" $api."*) [ -z "$try" ] || look $try >/dev/null ;; esac
  done 3<<<"$APIS"
  read_project
}

ensure_database() {
  local all db="" found label="database $DATABASE" good="FIRESTORE_NATIVE in $DB_LOCATION, DELETE_PROTECTION_ENABLED"
  if api_on firestore; then
    all=$(look firestore databases list) || exit 1
    db=$(pick "$all" -c --arg n "/databases/$DATABASE" '.[] | select(.name | endswith($n))')
  fi
  found=$(pick "$db" -r '"\(.type) in \(.locationId), \(.deleteProtectionState)"')
  DATABASE_MADE=${db:+yes}
  if [ -n "$db" ]; then judge "$label" "$good" "$found"; return 0; fi
  lacks "$label" "$good" "create Firestore $label in $DB_LOCATION (its place can't be changed later)" \
    firestore databases create --database="$DATABASE" --location="$DB_LOCATION" \
    --type=firestore-native --edition=standard --delete-protection
}

# Google's pages don't say what a database made by gcloud lets a browser do before
# any rules are released for it, so this asks it. No rules are published here: a
# release of its own would make every site deploy upload a new ruleset.
#   (a) No release for this database, so no path in it can have rules of its own.
#   (b) A stranger reading a made-up document is refused. "Not found" would mean
#       the stranger was let in to look.
#   (c) So is one asking for seasons/plane, which the site's own rules let anyone
#       read: this database hasn't fallen back on those rules.
#   (d) The same question to the site's database is answered. If even that is
#       refused (App Check does that), a refusal says nothing about this one.
ask_as_stranger() { # DATABASE DOCUMENT
  local code
  echo "no answer" >"$TMP/answer"
  code=$(curl -sS -o "$TMP/stranger" -w '%{http_code}' \
    "https://firestore.googleapis.com/v1/projects/$PROJECT/databases/$1/documents/$2") || return 1
  printf '%s ' "$code" | cat - "$TMP/stranger" | tr -s '\n ' ' ' >"$TMP/answer"
  case $code in 200 | 403 | 404) ;; *) return 1 ;; esac
}
check_closed() {
  local label="database $DATABASE: closed to browsers" release answer doc
  [ "$DATABASE_MADE" = yes ] && [ "$PHASE" = look ] || return 0
  patiently read_releases || die "couldn't read the security rules releases"
  jq -e '(.nextPageToken // "") == ""' "$TMP/releases" >/dev/null || die "too many security rules releases to be sure of any"
  release=$(jq -r --arg n "/releases/cloud.firestore/$DATABASE" \
    '[.releases[]? | select(.name | endswith($n)) | "\(.name) -> \(.rulesetName)"] | join(" ")' "$TMP/releases")
  [ -z "$release" ] || stuck "$label" "no security rules released for it" "$release"
  patiently ask_as_stranger "(default)" seasons/plane || true
  answer=$(cut -c1-300 "$TMP/answer")
  case $answer in
    200* | 404*) ;;
    *) stuck "$label" "a stranger is refused here, but not on the site's public page" "could not tell: the site's database answered $answer"
      return 0 ;;
  esac
  for doc in closed-check/none seasons/plane; do
    patiently ask_as_stranger "$DATABASE" "$doc" || true
    answer=$(cut -c1-300 "$TMP/answer")
    case $answer in 403*"Missing or insufficient permissions"*) ;; *) break ;; esac
  done
  case $answer in
    403*"Missing or insufficient permissions"*) [ -n "$release" ] || ok "$label (a stranger is refused, no rules released)" ;;
    200* | 404*)
      stuck "$label" "a stranger is refused (403)" "$answer"
      say '           !!! ANYONE MAY BE ABLE TO READ THIS DATABASE. Put nothing in it.\n           If it was made minutes ago, run --check once more before you worry.\n' ;;
    *) stuck "$label" "a stranger is refused (403)" "could not tell: $answer" ;;
  esac
}

# Google deletes a recording once it is 30 days old, usually within a day of that:
# "about 30 days" is the honest promise.
ensure_bucket() {
  local all bucket policy found role member
  local good='US, uniform access true, public access enforced, lifecycle Delete {"age":30}, soft delete 0s, versions false'
  all=$(look storage buckets list --raw) || exit 1
  bucket=$(pick "$all" -c --arg b "$BUCKET" '.[] | select(.name == $b)')
  found=$(pick "$bucket" -r '"\(.location), uniform access \(.iamConfiguration.uniformBucketLevelAccess.enabled // false), public access \(.iamConfiguration.publicAccessPrevention), lifecycle \([.lifecycle.rule[]? | "\(.action.type) \(.condition | with_entries(select(.value != null and .value != [])) | tojson)"] | join("; ")), soft delete \(.softDeletePolicy.retentionDurationSeconds // 0)s, versions \(.versioning.enabled // false)"')
  if [ -n "$bucket" ]; then judge "bucket $BUCKET" "$good" "$found"; else
    echo '{"rule":[{"action":{"type":"Delete"},"condition":{"age":30}}]}' >"$TMP/lifecycle.json"
    lacks "bucket $BUCKET" "$good" "create bucket $BUCKET" \
      storage buckets create "gs://$BUCKET" --location=US --uniform-bucket-level-access \
      --public-access-prevention --soft-delete-duration=0 --lifecycle-file="$TMP/lifecycle.json"
  fi
  # A new bucket lets every project Editor and Viewer in, and Google's default
  # accounts are often Editors. Owners stay: that is the parent.
  if [ -n "$bucket" ] || [ "$PHASE" = write ]; then
    policy=$(look storage buckets get-iam-policy "gs://$BUCKET") || exit 1
  else
    policy='{"bindings":[{"role":"roles/storage.legacyBucketOwner","members":["projectEditor:'$PROJECT'"]}]}'
  fi
  BUCKET_POLICY=$policy
  found=$(printf '%s' "$policy" | flat | jq -r '.[] | select(.[1] | test("^project(Editor|Viewer):")) | join("\t")')
  [ -z "$found" ] || wrong "bucket $BUCKET: basic roles" "project Owners only" "project Editors or Viewers get in"
  while IFS=$'\t' read -r role member _ <&3; do
    [ -z "$role" ] || fix "bucket $BUCKET: take project Editors and Viewers off it" \
      storage buckets remove-iam-policy-binding "gs://$BUCKET" --member="$member" --role="$role" --condition=None
  done 3<<<"$found"
  # objectUser: create, read, replace, delete, and no say in who else may.
  policy=$(pick "$policy" -c '.bindings = [.bindings[]? | .members |= map(select(test("^project(Owner|Editor|Viewer):") | not))]')
  access "bucket $BUCKET: who gets in" "$policy" \
    "$(want roles/storage.objectUser "serviceAccount:$API_SA" None)" \
    storage buckets add-iam-policy-binding "gs://$BUCKET"
}

ensure_account() { # EMAIL TITLE
  local label="account $1" keys disabled
  if ! has_account "$1"; then
    lacks "$label" "exists" "create service $label" iam service-accounts create "${1%%@*}" --display-name="$2"
    if [ "$PHASE" = write ]; then look iam service-accounts describe "$1" >/dev/null; fi
    return 0
  fi
  disabled=$(pick "$ACCOUNTS" -r --arg e "$1" '.[] | select(.email == $e) | .disabled // false')
  keys=$(look iam service-accounts keys list --iam-account="$1" --managed-by=user) || exit 1
  keys=$(pick "$keys" length)
  judge "$label" "switched off: false, downloaded keys: 0" "switched off: $disabled, downloaded keys: $keys"
}

# project_access EMAIL [ROLE CONDITION]...: exactly these roles on the project.
project_access() {
  local email=$1 theirs roles=()
  shift
  while [ $# -gt 0 ]; do roles+=("$1" "serviceAccount:$email" "$2"); shift 2; done
  theirs=$(pick "$POLICY" -c --arg m "serviceAccount:$email" \
    '{bindings: [.bindings[]? | select(.members | index([$m])) | .members = [$m]]}')
  access "account $email: project roles" "$theirs" "$(want "${roles[@]}")" \
    projects add-iam-policy-binding "$PROJECT"
}

# account_access EMAIL LABEL ROLE MEMBER: exactly this one may use the account.
account_access() {
  local policy='{}' # until it exists
  if has_account "$1" || [ "$PHASE" = write ]; then policy=$(look iam service-accounts get-iam-policy "$1") || exit 1; fi
  access "account $1: $2" "$policy" "$(want "$3" "$4" None)" iam service-accounts add-iam-policy-binding "$1"
}

# "Every service account of the project" can be given a role in one line, and ours are
# among them, though none of them is named.
readonly ALL_ACCOUNTS=cloudresourcemanager.googleapis.com/

# Only quiz-deployer may run code as the function's two accounts (the owner already
# can), and none of the three needs any other account. Keeps every grant on an
# account in $TMP/grants, for the GitHub login below.
check_accounts() {
  local email policy
  for email in "$API_SA" "$BUILD_SA"; do
    account_access "$email" "only quiz-deployer may run code as it" roles/iam.serviceAccountUser "serviceAccount:$DEPLOYER_SA"
  done
  : >"$TMP/grants"
  for email in $(pick "$ACCOUNTS" -r '.[].email'); do
    policy=$(look iam service-accounts get-iam-policy "$email") || exit 1
    pick "$policy" -c --arg e "$email" '.bindings[]? | {on: $e, role, member: .members[]}' >>"$TMP/grants"
  done
  none "quiz accounts: no use of any other account" "$(jq -r --arg ours "$API_SA $BUILD_SA $DEPLOYER_SA" '($ours | split(" ")) as $ours
    | select((.on as $on | $ours | index([$on]) | not) and (.member | ltrimstr("serviceAccount:") as $m | $ours | index([$m])))
    | "\(.member) has \(.role) on \(.on)"' "$TMP/grants")"
  none "quiz accounts: nothing given to every account at once" "$({ pick "$POLICY" -c '.bindings[]? | {on: "the project", role, member: .members[]}'; cat "$TMP/grants"; } |
    jq -r --arg all "$ALL_ACCOUNTS" 'select(.member | contains($all)) | "\(.member) has \(.role) on \(.on). "')"
}

ensure_role() {
  local all='[]' found label="role $DEPLOY_ROLE"
  if api_on iam; then all=$(look iam roles list --show-deleted) || exit 1; fi
  if ! pick "$all" -e --arg n "projects/$PROJECT/roles/$DEPLOY_ROLE" 'any(.[]; .name == $n)' >/dev/null; then
    lacks "$label" "$DEPLOY_PERMISSIONS" "create $label" iam roles create "$DEPLOY_ROLE" \
      --title="Quiz: deploy its function" --stage=GA --permissions="$DEPLOY_PERMISSIONS"
    return 0
  fi
  found=$(look iam roles describe "$DEPLOY_ROLE") || exit 1
  found=$(pick "$found" -r '(if .deleted then "deleted, " else "" end) + "\(.stage // "no stage"): " + ([.includedPermissions[]?] | sort | join(","))')
  judge "$label" "GA: $DEPLOY_PERMISSIONS" "$found"
}

# ---- The GitHub login ----
#
# Google knows a GitHub job only by what a provider's mapping says about it, and
# those names are shared by the whole pool, not kept per provider. So:
#   * our provider maps one attribute no other provider has, quiz_workflow, to a
#     fixed word, after its condition has checked repository, branch, file, event and
#     that the machine is GitHub's own. quiz-deployer trusts that word alone: the
#     roll-up's and the site's logins can't say it, so neither can become it.
#   * our provider maps nothing else but the subject every login must have. That
#     is unique per run, so the audit log says which run did what. NOTHING may
#     trust it. It isn't GitHub's "repo:...", so a quiz job can't match what the
#     roll-up's or the site's account trusts.
#   * that breaks only if an account trusts the whole pool, or another provider
#     maps quiz_workflow. Both are looked for first, and stop the login.
readonly TRUST_WORD=quiz-deploy
readonly SUBJECT="'quiz-deploy-run:' + assertion.run_id"

# Every login of every pool into $TMP/logins, deleted ones too: they can be undeleted.
# (gcloud doesn't list deleted pools. Undeleting one takes an owner.)
read_logins() {
  local all id
  : >"$TMP/logins"
  all=$(look iam workload-identity-pools list --location=global) || exit 1
  # Google puts pools of its own in a project, named <...>.system.id.goog. They
  # have no logins, and asking for them is an error. Nobody can make a pool with
  # a dot in its name, so this can't pass over a real one.
  for id in $(pick "$all" -r '.[].name | split("/") | last | select(endswith(".system.id.goog") | not)'); do
    look iam workload-identity-pools providers list --workload-identity-pool="$id" --location=global --show-deleted >"$TMP/some" || exit 1
    jq -c --argjson on "$(pick "$all" --arg id "/$id" 'any(.[]; (.name | endswith($id)) and .state == "ACTIVE" and .disabled != true)')" \
      --arg id "$id" '.[] | . + {pool: $id, isPoolOn: $on}' "$TMP/some" >>"$TMP/logins"
  done
}

# Ours goes in the pool that holds the roll-up's login, and only if that login is for
# this same repository: a number typed wrong here would let a stranger's in.
find_pool() { # POOL stays empty unless the pool is certain
  local held label="GitHub login: pool" good="one pool that is on, holding $ROLLUP_PROVIDER for repository $REPO_ID, $REPO"
  POOL=""
  held=$(jq -sc --arg n "/providers/$ROLLUP_PROVIDER" \
    '[.[] | select((.name | endswith($n)) and .state == "ACTIVE" and .isPoolOn) | {pool, condition: (.attributeCondition // "none")}]' "$TMP/logins")
  if pick "$held" -e --arg id "$REPO_ID" --arg repo "$REPO" 'length == 1 and (.[0].condition as $c
      | ([$c | scan("[\"\u0027]([0-9]+)[\"\u0027]")[]] | unique) == [$id]
      and ([$c | scan("[\"\u0027]([^\"\u0027/\\s]+/[^\"\u0027/\\s]+)(?:/\\.github/[^\"\u0027]*)?[\"\u0027]")[]] | unique | . - [$repo]) == [])' >/dev/null; then
    POOL=$(pick "$held" -r '.[0].pool')
  else
    stuck "$label" "$good" "$held"
  fi
}

ensure_login() {
  local label="GitHub login $PROVIDER" path mine found condition wanted trust
  TRUST=""
  if ! api_on iam || { [ "$PHASE" = write ] && [ ! -e "$TMP/logins" ]; }; then
    missing "$label" "a login for $WORKFLOW alone"
    by_hand "--apply once more: the IAM API has to be on before this can be planned."
    return 0
  fi
  read_logins
  find_pool
  path="projects/$NUMBER/locations/global/workloadIdentityPools/${POOL:-?}"
  none "GitHub: no other login naming the quiz" "$(jq -r --arg n "$path/providers/$PROVIDER" 'select(.name != $n and .state != "DELETED")
    | select([.name, .attributeCondition, .attributeMapping] | tojson | test("quiz"; "i")) | "login \(.name). "' "$TMP/logins")"
  [ -n "$POOL" ] || return 0
  trust="principalSet://iam.googleapis.com/$path/attribute.quiz_workflow/$TRUST_WORD"

  # Other logins in this pool that could say the word, and members a quiz job would
  # match on any account or the project.
  found=$(jq -r --arg p "$POOL" --arg n "$path/providers/$PROVIDER" 'select(.pool == $p and .name != $n
    and (.attributeMapping // {} | has("attribute.quiz_workflow"))) | "\(.name) claims quiz_workflow. "' "$TMP/logins")
  found+=$({ pick "$POLICY" -c '.bindings[]? | {on: "the project", member: .members[]}'; cat "$TMP/grants"; } |
    jq -r --arg p "/workloadIdentityPools/$POOL/" --arg d "$DEPLOYER_SA" --arg t "$trust" '
      select(.member | contains($p) and (endswith("/*") or contains("/attribute.quiz_workflow/") or contains("/subject/quiz-deploy-run:")))
      | select(.on != $d or .member != $t) | "\(.member) on \(.on). "')
  if [ -n "$found" ]; then
    stuck "$label" "nothing else in the pool trusts or claims a quiz job" "$found"
    return 0
  fi

  condition="assertion.repository_id == '$REPO_ID' && assertion.repository == '$REPO' && assertion.ref == 'refs/heads/main'"
  condition="$condition && assertion.workflow_ref == '$REPO/$WORKFLOW@refs/heads/main' && assertion.job_workflow_ref == '$REPO/$WORKFLOW@refs/heads/main'"
  condition="$condition && assertion.event_name in ['push', 'workflow_dispatch'] && assertion.runner_environment == 'github-hosted'"
  mine=$(jq -c --arg n "$path/providers/$PROVIDER" 'select(.name == $n)' "$TMP/logins")
  if [ -n "$mine" ]; then
    # Keys of its own (jwksJson) would let their holder sign in as any GitHub job.
    wanted=$(jq -cnS --arg c "$condition" --arg i "$ISSUER" --arg w "'$TRUST_WORD'" --arg s "$SUBJECT" \
      '{state: "ACTIVE", disabled: false, oidc: {issuerUri: $i}, condition: $c, mapping: {"attribute.quiz_workflow": $w, "google.subject": $s}}')
    found=$(pick "$mine" -cS '{state, disabled: (.disabled // false),
      oidc: (.oidc // {} | with_entries(select(.value != null and .value != "" and .value != []))), condition: .attributeCondition, mapping: .attributeMapping}')
    judge "$label" "$wanted" "$found"
  else
    lacks "$label" "$condition" "GitHub login: accept only $WORKFLOW on main of $REPO, as $PROVIDER" \
      iam workload-identity-pools providers create-oidc "$PROVIDER" --workload-identity-pool="$POOL" \
      --location=global --issuer-uri="$ISSUER" --attribute-condition="$condition" \
      --attribute-mapping="google.subject=$SUBJECT,attribute.quiz_workflow='$TRUST_WORD'"
  fi
  account_access "$DEPLOYER_SA" "only that login may become it" roles/iam.workloadIdentityUser "$trust"
  # Only a login that is right in every way is left out of the warnings below.
  if [ -n "$mine" ] && [ "$found" = "$wanted" ]; then TRUST=$trust; fi
}

ensure_secret() {
  local all='[]' policy='{}' versions='[]' found
  if api_on secretmanager; then all=$(look secrets list) || exit 1; fi
  found=$(pick "$all" -r --arg n "/secrets/$SECRET" '.[] | select(.name | endswith($n)) | .name')
  if [ -n "$found" ]; then
    ok "secret $SECRET"
  else
    lacks "secret $SECRET" "a container for the key" "create secret $SECRET, empty" \
      secrets create "$SECRET" --replication-policy=automatic
  fi
  if [ -n "$found" ] || [ "$PHASE" = write ]; then
    policy=$(look secrets get-iam-policy "$SECRET") || exit 1
    versions=$(look secrets versions list "$SECRET") || exit 1
  fi
  SECRET_POLICY=$policy
  access "secret $SECRET: who gets in" "$policy" \
    "$(want roles/secretmanager.secretAccessor "serviceAccount:$API_SA" None)" \
    secrets add-iam-policy-binding "$SECRET"
  if pick "$versions" -e 'any(.[]; .state == "ENABLED")' >/dev/null; then
    ok "secret $SECRET has a key in it (not read)"
  else
    missing "secret $SECRET: the key itself" "one enabled version"
    by_hand "add the OpenRouter key, as printed at the end of --apply."
  fi
}

# ---- The Hardpoint roll-up, which must keep working at every moment ----

rollup_state() { # open, both, locked, or what was found instead
  printf '%s' "$1" | flat | jq -r --arg m "$ROLLUP" --arg c "$DEFAULT_ONLY" '
    [.[] | select(.[1] == $m) | [.[0], .[2]]] | sort
    | if . == [["roles/datastore.user", "None"]] then "open"
      elif . == ([["roles/datastore.user", "None"], ["roles/datastore.user", $c]] | sort) then "both"
      elif . == [["roles/datastore.user", $c]] then "locked"
      else tojson end'
}

ensure_rollup() {
  local label="roll-up account" good="limited to the (default) database" state
  state=$(rollup_state "$POLICY")
  case $state in
    locked) ok "$label: $good" ;;
    both)
      wrong "$label" "$good" "the limit is in place, but the old wide access is still there too"
      by_hand "--lock-rollup, when the steps for it are done." ;;
    open)
      wrong "$label" "$good" "every database, no limit yet"
      fix "roll-up account: add the same role $good (the old one stays)" \
        projects add-iam-policy-binding "$PROJECT" --member="$ROLLUP" --role=roles/datastore.user \
        --condition="$DEFAULT_ONLY" ;;
    *) stuck "$label" "roles/datastore.user on the project, once" "$state" ;;
  esac
}

lock_rollup() {
  local answer state undo="gcloud projects add-iam-policy-binding $PROJECT --member=$ROLLUP --role=roles/datastore.user --condition=None"
  POLICY=$(look projects get-iam-policy "$PROJECT") || exit 1
  state=$(rollup_state "$POLICY")
  case $state in
    locked) echo "Already done: the roll-up account opens only the (default) database."; return 0 ;;
    open) die "the limited access isn't there yet. Run --apply first." ;;
    both) ;;
    *) die "the roll-up account isn't as expected, so nothing was changed: $state" ;;
  esac
  cat <<TEXT
This removes the roll-up account's wide access. The limited one, for the
(default) database, stays.

The job passing today does NOT prove the limited access works: the wide one is
still letting it in. What stands in for that proof is quiz-api, whose access has
the same kind of limit. So go on only if:
  1. --apply was at least 10 minutes ago, and then the proof for quiz-api
     printed 403 for (default) and 404 for quiz.
  2. On GitHub, Actions > Hardpoint roll-up > Run workflow has just passed.
  3. There is an hour or more before the nightly run at 03:17 UTC, to put it
     right if needed. It is $(date -u +%H:%M) UTC now.
If the job fails afterwards, this puts the wide access back:
  $undo
TEXT
  printf 'Type "it is proved" to go on: '
  read -r answer || answer=""
  [ "$answer" = "it is proved" ] || { echo "Nothing was changed."; exit 1; }
  PHASE=write UNDO=$undo # from here on, stopping for any reason prints it
  change projects remove-iam-policy-binding "$PROJECT" --member="$ROLLUP" --role=roles/datastore.user \
    --condition=None
  PHASE=look
  POLICY=$(look projects get-iam-policy "$PROJECT") || exit 1
  state=$(rollup_state "$POLICY")
  [ "$state" = locked ] || die "the roll-up account isn't as expected now: $state"
  cat <<TEXT
Done. Now wait 10 minutes, then run Actions > Hardpoint roll-up on GitHub again.
If it fails, undo with:
  $undo
TEXT
}

# ---- Everything, in order ----

survey() {
  PLAN="${1:-}" TODO=0 BY_HAND=0 STUCK=0 DATABASE_MADE=no
  read_project
  ensure_apis
  ensure_database
  check_closed
  ensure_account "$API_SA" "Quiz function"
  ensure_account "$BUILD_SA" "Quiz function builds"
  ensure_account "$DEPLOYER_SA" "Quiz deploys from GitHub"
  if [ "$PHASE" = write ]; then read_project; fi
  # Its logs need no role: Cloud Run collects what a container prints.
  project_access "$API_SA" roles/datastore.user "$QUIZ_ONLY"
  project_access "$BUILD_SA" roles/logging.logWriter None roles/artifactregistry.writer None \
    roles/storage.objectViewer "$SOURCE_ONLY"
  ensure_role
  project_access "$DEPLOYER_SA" "projects/$PROJECT/roles/$DEPLOY_ROLE" None
  ensure_bucket
  ensure_secret
  check_accounts
  ensure_login
  ensure_rollup
}

# Project-wide roles reach the new things too, and can't be fenced off from here.
# This looks for the usual ones by name. It isn't a full answer to "who can".
warn_who_else() {
  cat <<TEXT

WARNING: these can probably reach the quiz too, through roles they hold on the
whole project, or on its bucket or secret. Nothing here changes them. (Not shown:
Google's own agents, and roles held on a folder or organisation above it, on one
function, or through a group.)
TEXT
  printf '%s\n' "$POLICY" "$BUCKET_POLICY" "$SECRET_POLICY" | jq -r \
    --arg ours "$API_SA $BUILD_SA $DEPLOYER_SA" --arg limited "${DEFAULT_ONLY%,title=*}" '.bindings[]? | . as $b
    | select(.role | test("^roles/(owner|admin|editor|writer|viewer|reader|(datastore|firebase|firebaserules|storage|secretmanager|resourcemanager|cloudfunctions|run|cloudbuild)\\..*|iam\\.(serviceAccount.*|securityAdmin|workloadIdentity.*))$|^(projects|organizations)/"))
    | select("expression=\(.condition.expression?)" != $limited) | .members[]
    | select(test("^deleted:|@gcp-sa-|:service-[0-9]+@") | not)
    | select(ltrimstr("serviceAccount:") as $e | $ours | split(" ") | index([$e]) | not)
    | "  \(.) (\($b.role)\(if $b.role | startswith("roles/") then "" else ", a custom role: look inside" end)\(if $b.condition then ", only if " + $b.condition.expression else "" end))"'
}

# GitHub signs in through a workload identity pool. Which accounts can such a login
# become, in one step or several, and could any of them (or the login itself) put
# its own code in the quiz's place? And which build triggers run code when somebody
# pushes? Not WRONG: the site's own deploys may need these, and this script can't
# judge that. But the function mustn't go live while there is one. The quiz's own login
# is left out of this, once ensure_login has found it exactly right (TRUST).
warn_github() {
  local found all where triggers=""
  if ! api_on iam; then printf '\nWhat GitHub can already do is not known until the IAM API is on.\n'; return 0; fi
  found=$(printf '%s' "$POLICY" | jq -r --slurpfile all "$TMP/grants" --arg deploy "$CAN_DEPLOY" --arg become "$CAN_BECOME" \
    --arg deployer "$DEPLOYER_SA" --arg trust "$TRUST" '
    [$all[] | select([.on, .role, .member] != [$deployer, "roles/iam.workloadIdentityUser", $trust])] as $grants
    | def grow: . as $in
      | (. + [$grants[] | select((.role | test($become)) and (.member as $m | $in | index([$m]))) | "serviceAccount:\(.on)"] | unique)
      | if . == $in then . else grow end;
    [.bindings[]?] as $project
    | ([$grants[].member, $project[].members[]] | map(select(contains("/workloadIdentityPools/"))) | unique | grow)[] as $who
    | [$project[] | select((.members | index([$who])) and (.role | test($deploy)))
        | .role + (if .role | startswith("roles/") then "" else " (custom: look inside)" end)
          + (if .condition then " only if \(.condition.expression)" else "" end)]
    | "  \($who | ltrimstr("serviceAccount:")): \(if . == [] then "none" else "!! " + join(", ") end)"')
  if api_on cloudbuild; then
    # gsub: names are whatever somebody typed, and codes in them could redraw the screen.
    for where in global "$REGION"; do
      all=$(look builds triggers list --region="$where") || exit 1
      triggers+=$(pick "$all" -r --arg w "$where" '.[]
        | [(.github | select(.name) | "\(.owner)/\(.name)"), .triggerTemplate.repoName, .repositoryEventConfig.repository,
           .developerConnectEventConfig.gitRepositoryLink, .sourceToBuild.uri, .sourceToBuild.repository,
           .gitFileSource.uri, .gitFileSource.repository] as $repos
        | "  !! \(.name // .id) (\($w)): from \($repos | map(values) | first // "no repository named"), runs as \(.serviceAccount // "the default account" | split("/") | last)" | gsub("[[:cntrl:]]"; "")')$'\n'
    done
    triggers=$(printf '%s' "$triggers" | sed '/^$/d')
  fi
  case $found in
    *": !! "*)
      GITHUB_IN=yes
      printf '\n!!! GITHUB CAN SIGN IN AS THESE. Through the project-wide roles marked !! it may be\nable to put its own code in place of the quiz, or act as quiz-api, already:\n' ;;
    *) printf '\nGitHub can sign in as these. None holds, on the whole project, one of the usual\nroles that can deploy a function or act as quiz-api:\n' ;;
  esac
  printf '%s\n' "${found:-  nobody}"
  [ -z "$TRUST" ] || printf 'Left out: %s on main, which becomes quiz-deployer. That one is meant to.\n' "$WORKFLOW"
  if [ -n "$triggers" ]; then
    GITHUB_IN=yes
    printf '\n!!! BUILD TRIGGERS. A push may start these, and they may be able to replace the quiz:\n%s\n' "$triggers"
  elif api_on cloudbuild; then
    printf 'No build triggers in global or %s.\n' "$REGION"
  else
    echo "No build triggers: the Cloud Build API is off."
  fi
  cat <<TEXT
Not seen: a key downloaded from an account and given to GitHub, build triggers in
regions other than global and $REGION, and roles held through a group, on a folder
or organisation, or on one function or service.
TEXT
}

variables() {
  [ -n "$TRUST" ] || return 0
  cat <<TEXT

What $WORKFLOW needs to know (neither is a secret):
  gh variable set GCP_QUIZ_PROVIDER --body projects/$NUMBER/locations/global/workloadIdentityPools/$POOL/providers/$PROVIDER --repo $REPO
  gh variable set GCP_QUIZ_SA --body $DEPLOYER_SA --repo $REPO
TEXT
}

next_steps() {
  cat <<TEXT

BY HAND, IN THIS ORDER
1. The OpenRouter key. Paste it at the empty prompt and press Enter: it isn't
   shown, and doesn't land in your shell history. Then --apply again: "Nothing to change."
     read -rs KEY && [ -n "\$KEY" ] && printf '%s' "\$KEY" | gcloud secrets versions add $SECRET --data-file=- --project=$PROJECT; unset KEY
2. 10 minutes after --apply, prove quiz-api's limit. This lends you the account for
   20 minutes, asks each database for a made-up document, and hands the loan back.
   403: refused. 404: let in. 401: the loan hadn't arrived, so run it again.
     prove() (
       loan="\$1@$SA_DOMAIN --member=user:\$(gcloud config get-value account) --role=roles/iam.serviceAccountTokenCreator --project=$PROJECT --format=none"
       limit="expression=request.time < timestamp(\"\$(date -u -d '+20 minutes' +%FT%TZ)\"),title=quiz-proof"
       gcloud iam service-accounts add-iam-policy-binding \$loan --condition="\$limit"; sleep 120
       token=\$(gcloud auth print-access-token --impersonate-service-account=\$1@$SA_DOMAIN)
       for db in "(default)" $DATABASE; do
         curl -s -o /dev/null -w "\$1 on \$db: %{http_code}\n" -H "Authorization: Bearer \$token" \\
           "https://firestore.googleapis.com/v1/projects/$PROJECT/databases/\$db/documents/proof/none"
       done
       gcloud iam service-accounts remove-iam-policy-binding \$loan --condition="\$limit"
     )
     prove quiz-api            # (default): 403, $DATABASE: 404
3. On GitHub, Actions > Hardpoint roll-up. When it passes, and well before 03:17 UTC,
   run this script with --lock-rollup. Wait 10 minutes and run the roll-up again. If it
   fails, run the undo command that --lock-rollup printed. If it passes:
     prove analytics-rollup    # (default): 404, $DATABASE: 403
4. This script with --check: "All OK." If it says NOT SAFE TO PUT THE FUNCTION LIVE,
   the setup is done, but what is marked !! has to be sorted out before LATER.
LATER, once --check says "All OK.": the first deploy, by hand, with scripts/quiz/deploy.sh.
It prints the one command that lets the game call the function. After that, set the two
variables on GitHub, and every change on main goes live by itself.
TEXT
}

[ $# = 1 ] || { usage; exit 2; }
case $1 in --check | --apply | --lock-rollup) ;; *) usage; exit 2 ;; esac
check_project
case $1 in
  --lock-rollup) lock_rollup ;;
  --check)
    survey
    warn_who_else
    warn_github
    variables
    state="Set up, but"
    if [ $((TODO + BY_HAND + STUCK)) != 0 ]; then
      printf '\nNot finished: %s to apply, %s for you, %s to look into.\n' "$TODO" "$BY_HAND" "$STUCK"
      state="And"
    elif [ "$GITHUB_IN" = no ]; then
      printf '\nAll OK.\n'
      exit 0
    fi
    [ "$GITHUB_IN" = no ] ||
      printf '\n%s NOT SAFE TO PUT THE FUNCTION LIVE: GitHub may already be able to replace it. See !!! above.\n' "$state"
    exit 1 ;;
  --apply)
    survey
    PLAN=$(printf '%s' "$PLAN" | awk '!seen[$0]++')
    if [ -z "$PLAN" ]; then
      printf '\nNothing to change.\n'
    else
      [ "$STUCK" = 0 ] || printf '\n%s to look into (WRONG, above). Better to stop here and sort that out first.\n' "$STUCK"
      printf '\nCHANGES TO MAKE in the live project %s:\n%s\n\nThis takes a few minutes. If it stops part of the way, that is safe: run --check,
then --apply again, and it goes on from there.
Type "yes" to make them: ' "$PROJECT" "$PLAN"
      read -r answer || answer=""
      [ "$answer" = yes ] || { echo "Nothing was changed."; exit 1; }
      PHASE=write TRIES=12
      before=$STUCK
      survey "$PLAN"
      PHASE=look
      printf '\nCHECKING\n'
      # What was just made can be missing from a list for a while: look again, twice.
      for n in 1 2 3; do
        survey >"$TMP/said"
        [ $((TODO + STUCK)) != 0 ] && [ "$before" = 0 ] && [ "$n" != 3 ] || break
        [ "$WAIT" = 0 ] || sleep "$WAIT"
      done
      cat "$TMP/said"
    fi
    variables
    [ "$BY_HAND" = 0 ] || next_steps
    if [ $((TODO + STUCK)) != 0 ]; then
      printf '\nNOT AS EXPECTED: %s still to apply, %s to look into (see WRONG above).\n' "$TODO" "$STUCK"
      exit 1
    fi
    [ "$BY_HAND" != 0 ] || printf '\nNothing left to do here but this script with --check: "All OK."\n' ;;
esac
