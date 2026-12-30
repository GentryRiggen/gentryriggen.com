// Tries the judge on every sample answer and the hard cases. It costs money,
// says how much first, and asks. In the repository's folder:
//   (cd functions/quiz && npm ci)
//   read -rs QUIZ_OPENROUTER_KEY && export QUIZ_OPENROUTER_KEY
//   node scripts/quiz/run.mjs judge-eval
import { byHand } from "./asking";
import { judgeEval } from "./evalJudge";

void byHand(judgeEval);
