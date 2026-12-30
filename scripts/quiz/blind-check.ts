// Has another model answer every question without seeing our answers, and lists
// where the two differ. It costs money, says how much first, and asks. In the
// repository's folder:
//   (cd functions/quiz && npm ci)
//   read -rs QUIZ_OPENROUTER_KEY && export QUIZ_OPENROUTER_KEY
//   node scripts/quiz/run.mjs blind-check
import { byHand } from "./asking";
import { blindCheck } from "./checkBlind";

void byHand(blindCheck);
