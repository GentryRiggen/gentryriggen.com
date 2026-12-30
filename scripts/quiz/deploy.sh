#!/usr/bin/env bash
#
# Puts the quiz's function live. Two ways, one command:
#
# BY ITSELF: a push to main that changes functions/quiz, lib/quiz or this file runs
# .github/workflows/quiz-deploy.yml, which tests it and then runs
#   bash scripts/quiz/deploy.sh --from-github <commit>
# as quiz-deployer, an account that can do little else (cloud-setup.sh says what).
#
# BY HAND, for the very first deploy, or to go back to an older commit. Run it in
# Cloud Shell, signed in as the project owner, from a fresh clone:
#
#   git clone https://github.com/GentryRiggen/gentryriggen.com.git && cd gentryriggen.com
#   git checkout <commit>
#   (read what changed, the scripts too: they run with your access)
#   bash scripts/quiz/cloud-setup.sh --check      go on only after "All OK."
#   bash scripts/quiz/deploy.sh <commit, all 40 characters>
#
# By hand it shows what it will do and asks first. The commit must be on main. What
# goes up is the commit's own functions/quiz, with lib/quiz inside as lib/quiz, never
# the files lying in the folder. It runs no npm, node or other code from the
# repository, because this shell holds access to the project: Google builds the
# function, as quiz-build. Afterwards it checks that what is live is this commit, and
# that a stranger is turned away.
#
# From GitHub everything printed here is PUBLIC.

set -euo pipefail
export CLOUDSDK_CORE_DISABLE_PROMPTS=1 CLOUDSDK_CORE_SHOULD_PROMPT_TO_ENABLE_API=false

readonly PROJECT=gentryriggen
readonly REGION=us-central1
readonly FUNCTION=quiz
readonly SECRET=QUIZ_OPENROUTER_KEY
readonly REPO=GentryRiggen/gentryriggen.com
readonly ORIGIN=https://github.com/$REPO
readonly WORKFLOW=.github/workflows/quiz-deploy.yml
readonly SA_DOMAIN="$PROJECT.iam.gserviceaccount.com"
readonly URL="https://$REGION-$PROJECT.cloudfunctions.net/$FUNCTION"
readonly WAIT=${QUIZ_DEPLOY_WAIT:-10} # seconds between tries at the end; the tests set 0

die() { printf '\nSTOPPED, and nothing was changed: %s\n' "$*" >&2; exit 1; }
unsure() { printf '\nDEPLOYED, BUT NOT RIGHT: %s\n' "$*" >&2; exit 1; }
is_commit() { [[ $1 =~ ^[0-9a-f]{40}$ ]]; }
is_folder() { [ "$(git cat-file -t "$COMMIT:$1" 2>/dev/null)" = tree ]; }

from=hand
if [ "${1:-}" = --from-github ]; then from=github; shift; fi
[ $# = 1 ] && is_commit "$1" || die "give it one commit, all 40 characters: bash scripts/quiz/deploy.sh <commit>"
readonly COMMIT=$1

# Nobody is asked from GitHub, so --from-github is for that one workflow, on main.
# This stops a mistake, not an attacker: what holds is Google's side, where only that
# workflow's login can become quiz-deployer.
if [ "$from" = github ]; then
  [ "${GITHUB_ACTIONS:-}" = true ] && [ "${GITHUB_REPOSITORY:-}" = "$REPO" ] &&
    [ "${GITHUB_REF:-}" = refs/heads/main ] && [ "${GITHUB_SHA:-}" = "$COMMIT" ] &&
    [ "${GITHUB_WORKFLOW_REF:-}" = "$REPO/$WORKFLOW@refs/heads/main" ] ||
    die "--from-github is only for $WORKFLOW on main. By hand, leave it out"
  case ${GITHUB_EVENT_NAME:-} in push | workflow_dispatch) ;; *) die "a '${GITHUB_EVENT_NAME:-}' event doesn't deploy" ;; esac
fi
cd "$(dirname "${BASH_SOURCE[0]}")/../.."

# ---- Is this the public repository, at that commit, and is it on main? ----

origin=$(git remote get-url origin) || die "this isn't a clone of $ORIGIN"
[ "${origin%.git}" = "$ORIGIN" ] || die "origin is $origin, not $ORIGIN.git"
git fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main || die "couldn't fetch main from GitHub"
git merge-base --is-ancestor "$COMMIT" refs/remotes/origin/main 2>/dev/null || die "$COMMIT isn't on main"
[ "$(git rev-parse HEAD)" = "$COMMIT" ] || die "the clone is at another commit. First: git checkout $COMMIT"
git show "$COMMIT:scripts/quiz/deploy.sh" | cmp -s - scripts/quiz/deploy.sh || die "this script isn't the one from that commit"
is_folder functions/quiz || die "There is no function to deploy yet (no functions/quiz in that commit)."
is_folder lib/quiz || die "There is no function to deploy yet (no lib/quiz in that commit)."
# A link could point at anything in this shell; a submodule would go up empty.
links=$(git ls-tree -r "$COMMIT" functions/quiz lib/quiz | awk '$1 == "120000" || $1 == "160000"')
[ -z "$links" ] || die "it holds links, which aren't uploaded: $links"

# Main may have moved on while this waited its turn. If what goes up, or how, is
# different there, the push that changed it has a run of its own, behind this one: deploying the
# older code first would only swap the function twice, or, when an old run is started
# again, put old code back. That ends green, because nothing is wrong and red would cry
# wolf at every quick second merge. If the newer run fails, that one is red.
if [ "$from" = github ] &&
  ! git diff --quiet --no-ext-diff "$COMMIT" refs/remotes/origin/main -- functions/quiz lib/quiz scripts/quiz/deploy.sh; then
  echo "::notice title=Nothing deployed::main has newer code for the function than $COMMIT. That push has a run of its own: check that it is green, and if there is none, use Run workflow. To go back to an older commit, deploy it by hand."
  exit 0
fi

# ---- Exactly the commit's files ----

# git archive leaves out or rewrites what a .gitattributes tells it to, wherever that
# file is and whatever it says. So every file is checked against the commit's own.
unpack() { # FOLDER TO
  local entry id path
  git archive "$COMMIT:$1" | tar -xf - -C "$2"
  while IFS= read -r -d '' entry <&3; do
    path=${entry#*$'\t'} id=${entry%%$'\t'*}
    [ "$(git hash-object --no-filters -- "$2/$path" 2>/dev/null)" = "${id##* }" ] ||
      die "$1/$path wouldn't go up as it is in the commit. Is there a .gitattributes?"
  done 3< <(git ls-tree -r -z "$COMMIT:$1")
}

SOURCE=$(mktemp -d "${TMPDIR:-/tmp}/quiz.XXXXXX")
trap 'rm -rf "$SOURCE" "$SOURCE.err"' EXIT
unpack functions/quiz "$SOURCE"
[ ! -e "$SOURCE/lib" ] || die "functions/quiz has a lib of its own, where lib/quiz has to go"
mkdir -p "$SOURCE/lib/quiz"
unpack lib/quiz "$SOURCE/lib/quiz"
# Or gcloud would leave out what .gitignore names, and say nothing.
: >"$SOURCE/.gcloudignore"

# ---- What is live now, and what would change ----

project=$(gcloud config get-value project 2>/dev/null) || die "gcloud isn't working here: run this in Cloud Shell"
[ "$project" = "$PROJECT" ] || die "gcloud is set to '$project'. First: gcloud config set project $PROJECT"
# One function by its name, not a list: quiz-deployer may not list them.
describe() { gcloud functions describe "$FUNCTION" --region="$REGION" --project="$PROJECT" --format=json; }
if live=$(describe 2>"$SOURCE.err"); then
  live=$(printf '%s' "$live" | jq -er '"\(.labels.commit // "none" | gsub("\\s"; "_")) last changed \(.updateTime)\(if .state == "ACTIVE" then "" else ", state \(.state): what runs may be older than its label" end), runs as \(.serviceConfig.serviceAccountEmail), built as \(.buildConfig.serviceAccount // "the default account" | split("/") | last)"') ||
    die "didn't understand what is live now"
elif grep -Fq 'status=[404]' "$SOURCE.err"; then
  live=""
  [ "$from" = hand ] || die "there is no function yet, and GitHub can't make one. The first deploy is by hand"
else
  cat "$SOURCE.err" >&2
  die "couldn't read what is live now"
fi
was=${live%% *} live=${live#* }

# The label is only ever used in a command once it is known to be a commit's id.
if [ -z "$live" ]; then
  changes="nothing to compare with: read functions/quiz and lib/quiz themselves"
elif ! is_commit "$was"; then
  changes="NOT KNOWN: the live function doesn't say which commit it came from"
elif ! git cat-file -e "$was^{commit}" 2>/dev/null; then
  changes="NOT KNOWN: the live function's commit, $was, isn't in this clone"
elif ! git merge-base --is-ancestor "$was" refs/remotes/origin/main; then
  changes="NOT KNOWN: the live function's commit, $was, was never on main"
else
  # --text: a .gitattributes can have files shown as "Bin", without their lines.
  # cat -v: or codes in a file could hide lines, or move them, on the screen.
  since=("$was..$COMMIT" -- scripts/quiz functions/quiz lib/quiz)
  changes=$(git --no-pager diff --stat "${since[@]}") || die "couldn't compare with what is live now"
  changes="from $was, which the live function is labelled with
${changes:- no change in these three folders}
          To read it all: git diff --text ${since[*]} | cat -v | less"
fi
behind=$(git rev-list --count "$COMMIT..refs/remotes/origin/main")
if [ "$behind" = 0 ]; then newest="the newest on main"; else newest="NOT the newest: main is $behind commits further on"; fi

# The speech model runs in the function: it is measured to need about 1.4 GB and
# all the processor it can get. functions/quiz/src/budget.ts has the same numbers.
# No --min-instances: one kept waiting day and night costs real money.
#
# Neither --allow-unauthenticated nor --no-allow-unauthenticated, ever: without
# them a new function lets nobody in, and a later deploy leaves who may call it alone.
#
# --format=none: or it ends by printing the function's whole description.
deploy=(gcloud functions deploy "$FUNCTION" --gen2 --region="$REGION" --project="$PROJECT"
  --runtime=nodejs24 --entry-point=quiz --trigger-http --source="$SOURCE" --max-instances=2
  --run-service-account="quiz-api@$SA_DOMAIN"
  --build-service-account="projects/$PROJECT/serviceAccounts/quiz-build@$SA_DOMAIN"
  --cpu=4 --memory=4Gi --concurrency=8 --timeout=120s
  --set-secrets="$SECRET=$SECRET:latest"
  --update-labels="commit=$COMMIT" --format=none)

cat <<TEXT
Commit    $COMMIT
          $(git log -1 --format='%cs  %s' "$COMMIT" | tr -d '\000-\010\013-\037\177')
          $newest
Live now  ${live:-nothing: this is the first deploy}
Changes   $changes
Command   ${deploy[*]}

TEXT
if [ "$from" = hand ]; then
  answer=""
  if [ -t 0 ]; then read -r -p 'Type "deploy" to put it live: ' answer || answer=""; fi
  [ "$answer" = deploy ] || { echo "Nothing was changed."; exit 1; }
fi

# If the upload fails, gcloud prints the signed address it was sending to, and whoever
# has that can upload in its place. So what follows the ? in such an address goes.
"${deploy[@]}" 2>&1 | sed -u -E 's#(https://[a-z0-9.-]*storage\.googleapis\.com/[^?[:space:]]*)\?[^[:space:]]*#\1?(hidden)#g' || {
  printf '\nTHE DEPLOY FAILED. Read the message above. Running this again is safe.\n' >&2
  exit 1
}

# ---- Is it live, and is a stranger turned away? ----

found=$(describe 2>/dev/null | jq -r '"\(.state), commit \(.labels.commit), runs as \(.serviceConfig.serviceAccountEmail), built as \(.buildConfig.serviceAccount // "the default account" | split("/") | last)\(if .serviceConfig.allTrafficOnLatestRevision != true then ", BUT AN OLDER REVISION MAY STILL ANSWER" else "" end)"') ||
  unsure "couldn't read the function back"
right="ACTIVE, commit $COMMIT, runs as quiz-api@$SA_DOMAIN, built as quiz-build@$SA_DOMAIN"
[ "$found" = "$right" ] || unsure "the function isn't as this script leaves it.
  expected: $right
  found:    $found"

code="" n=0
while [ "$code" != 401 ] && [ "$n" -lt 12 ]; do
  [ "$n" = 0 ] || [ "$WAIT" = 0 ] || sleep "$WAIT"
  n=$((n + 1))
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 30 "$URL/kids") || code="no answer"
  # A new function lets nobody call it: waiting won't change that.
  if [ "$code" = 403 ] && [ -z "$live" ]; then break; fi
done
if [ "$code" = 403 ] && [ "$from" = hand ]; then
  unsure "Google lets nobody call it. After the first deploy that is always so. Let the game in:
  gcloud functions add-invoker-policy-binding $FUNCTION --region=$REGION --member=allUsers --project=$PROJECT
Then this should say 401:
  curl -s -o /dev/null -w '%{http_code}\n' $URL/kids"
fi
[ "$code" = 401 ] || unsure "a stranger asking $URL/kids should be told 401, and got: $code"

printf '\nDeployed. %s is live, answers, and turns strangers away (401).\n' "$COMMIT"
