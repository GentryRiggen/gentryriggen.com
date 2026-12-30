#!/usr/bin/env bash
#
# Puts the quiz's function live, by hand. This is the only way it gets there:
# GitHub has no part in it. Run it in Cloud Shell, signed in as the project owner,
# from a fresh clone, at the commit you mean to put live:
#
#   git clone https://github.com/GentryRiggen/gentryriggen.com.git && cd gentryriggen.com
#   git checkout <commit>
#   (read what changed, the scripts too: they run with your access)
#   bash scripts/quiz/cloud-setup.sh --check      go on only after "All OK."
#   bash scripts/quiz/deploy.sh <commit, all 40 characters>
#
# It shows what it will do and asks first. The commit must be on main. What goes
# up is the commit's own functions/quiz, with lib/quiz inside as lib/quiz, never
# the files lying in the folder. It runs no npm, node or other code from the
# repository, because this shell holds the owner's access: Google builds the
# function, as quiz-build.
#
# It can't be tried until functions/quiz exists: until then it says so and stops.

set -euo pipefail
export CLOUDSDK_CORE_DISABLE_PROMPTS=1 CLOUDSDK_CORE_SHOULD_PROMPT_TO_ENABLE_API=false

readonly PROJECT=gentryriggen
readonly REGION=us-central1
readonly FUNCTION=quiz
readonly SECRET=QUIZ_OPENROUTER_KEY
readonly ORIGIN=https://github.com/GentryRiggen/gentryriggen.com
readonly SA_DOMAIN="$PROJECT.iam.gserviceaccount.com"
readonly URL="https://$REGION-$PROJECT.cloudfunctions.net/$FUNCTION"

die() { printf '\nSTOPPED, and nothing was changed: %s\n' "$*" >&2; exit 1; }
is_commit() { [[ $1 =~ ^[0-9a-f]{40}$ ]]; }
is_folder() { [ "$(git cat-file -t "$COMMIT:$1" 2>/dev/null)" = tree ]; }

[ $# = 1 ] && is_commit "$1" || die "give it one commit, all 40 characters: bash scripts/quiz/deploy.sh <commit>"
readonly COMMIT=$1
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
trap 'rm -rf "$SOURCE"' EXIT
unpack functions/quiz "$SOURCE"
[ ! -e "$SOURCE/lib" ] || die "functions/quiz has a lib of its own, where lib/quiz has to go"
mkdir -p "$SOURCE/lib/quiz"
unpack lib/quiz "$SOURCE/lib/quiz"
# Or gcloud would leave out what .gitignore names, and say nothing.
: >"$SOURCE/.gcloudignore"

# ---- What is live now, and what would change ----

project=$(gcloud config get-value project 2>/dev/null) || die "gcloud isn't working here: run this in Cloud Shell"
[ "$project" = "$PROJECT" ] || die "gcloud is set to '$project'. First: gcloud config set project $PROJECT"
live=$(gcloud functions list --regions="$REGION" --project="$PROJECT" --format=json) || die "couldn't read what is live now"
live=$(printf '%s' "$live" | jq -r --arg n "/functions/$FUNCTION" '.[] | select(.name | endswith($n))
  | "\(.labels.commit // "none" | gsub("\\s"; "_")) last changed \(.updateTime)\(if .state == "ACTIVE" then "" else ", state \(.state): what runs may be older than its label" end), runs as \(.serviceConfig.serviceAccountEmail), built as \(.buildConfig.serviceAccount // "the default account" | split("/") | last)"') ||
  die "didn't understand what is live now"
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
deploy=(gcloud functions deploy "$FUNCTION" --gen2 --region="$REGION" --project="$PROJECT"
  --runtime=nodejs24 --entry-point=quiz --trigger-http --source="$SOURCE" --max-instances=2
  --run-service-account="quiz-api@$SA_DOMAIN"
  --build-service-account="projects/$PROJECT/serviceAccounts/quiz-build@$SA_DOMAIN"
  --cpu=4 --memory=4Gi --concurrency=8 --timeout=120s
  --set-secrets="$SECRET=$SECRET:latest"
  --update-labels="commit=$COMMIT")

cat <<TEXT
Commit    $COMMIT
          $(git log -1 --format='%cs  %s' "$COMMIT" | tr -d '\000-\010\013-\037\177')
          $newest
Live now  ${live:-nothing: this is the first deploy}
Changes   $changes
Command   ${deploy[*]}

TEXT
answer=""
if [ -t 0 ]; then read -r -p 'Type "deploy" to put it live: ' answer || answer=""; fi
[ "$answer" = deploy ] || { echo "Nothing was changed."; exit 1; }

"${deploy[@]}" || {
  printf '\nTHE DEPLOY FAILED. Read the message above. Running this again is safe.\n' >&2
  exit 1
}

cat <<TEXT

Deployed. Check that it answers, and lets no stranger in:
  curl -s -o /dev/null -w '%{http_code}\n' $URL/kids
401 is right. Only if it says 403 (always so the first time), let the game call it:
  gcloud functions add-invoker-policy-binding $FUNCTION --region=$REGION --member=allUsers --project=$PROJECT
TEXT
