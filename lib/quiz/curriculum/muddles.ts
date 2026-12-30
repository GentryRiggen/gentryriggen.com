import type { Ask } from "../types";

/**
 * Something Dunno worked out himself, for the child to check at the end of a
 * round. Only for a question they got right in it, so it is likely to go well.
 */
export interface Muddle {
  /** The question it goes with: the same idea, never the same numbers or story. */
  questionId: string;
  /**
   * What he thinks and how he got there, in his own words, without asking
   * anything: "I did 10 take away 6. I counted back and landed on 5."
   */
  claim: string;
  /** Now and then he is right, or the answer would always be no. */
  isRight: boolean;
  /**
   * Asked once they say he is wrong. Spoken, never tapped or read aloud. Grade 1:
   * "What is it, then?" Grade 3: "Where did I go wrong?" Grade 2: either one.
   * When he is right, it is asked of a child who says he isn't, and any answer ends kindly in `look`.
   */
  then: Ask;
  /** When they put him right. His slip, owned: "Oh! 4. I counted the 10 too." */
  oh: string;
  /** Always the last thing said: the right sentence, whole. "10 take away 6 is 4." */
  look: string;
}
