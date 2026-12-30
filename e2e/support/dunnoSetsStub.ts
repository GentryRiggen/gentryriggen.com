import type { NoDraft } from "../../lib/quiz/api";
import {
  ownCard,
  type DraftRequest,
  type GiveAgain,
  type ParentSet,
  type SetCard,
  type SetChange,
} from "../../lib/quiz/sets";

/** The part of the made-up function that has to do with sets. */
export interface SetsStub {
  sets: ParentSet[];
  saved: SetChange[];
  /** How long Claude takes. */
  draftMs: number;
  /** Why Claude writes and checks nothing. */
  noDraft?: NoDraft;
}

const card = (
  say: string,
  answer: string,
  more: Partial<SetCard> = {}
): SetCard => ({ ...ownCard(say, answer), ...more });

const open = (accept: string[], mustInclude: string): SetCard["expected"] => ({
  kind: "open",
  accept,
  mustInclude,
  commonMistakes: [],
});

/** What Claude writes, whatever it is asked. */
const WRITTEN: SetCard[] = [
  card(
    "Why does a lighthouse have to be so tall?",
    "So that ships can see its light from far away. The sea curves, and that hides things that are low down.",
    {
      otherWay: "What good is it to put the light up so high?",
      hint: "Think of standing on a hill. How far can you see from there?",
      expected: open(
        ["so ships can see it from far away", "you can see it from farther"],
        "Says that it can be seen from far away."
      ),
      about: "why a lighthouse is so tall",
    }
  ),
  card(
    "How does a sailor know which lighthouse they are looking at?",
    "By how it blinks. Every lighthouse has its own pattern.",
    {
      otherWay: "Two lights shine in the dark. How could you tell them apart?",
      hint: "The light isn’t always on. Think of a secret code.",
      expected: open(
        ["it blinks its own way"],
        "Says that they blink differently."
      ),
      about: "how sailors tell lighthouses apart",
    }
  ),
  card("How many lighthouses are there in Michigan?", "129", {
    otherWay: "Michigan has more lighthouses than any other state. How many?",
    hint: "It is more than a hundred.",
    about: "how many lighthouses Michigan has",
  }),
  card(
    "What did a lighthouse keeper do all night: fish, keep the lamp burning, or ring a bell?",
    "Keep the lamp burning. If it went out, a ship could hit the rocks.",
    {
      otherWay: "What was the keeper’s most important job at night?",
      hint: "What would happen to the ships if nobody did it?",
      expected: { kind: "tap", answer: "keep the lamp burning" },
      choices: [
        { label: "catch fish" },
        { label: "keep the lamp burning" },
        { label: "ring a bell" },
      ],
      about: "what a lighthouse keeper did all night",
    }
  ),
  card(
    "What would a ship do in thick fog, when nobody can see the light?",
    "Listen for the foghorn. It is so loud that you hear it from miles away.",
    {
      otherWay: "Fog hides the light. What else could warn a ship?",
      hint: "If your eyes can’t help you, what can?",
      expected: open(["listen for the horn"], "Says that they go by a sound."),
      about: "what ships do in fog",
    }
  ),
];
const DOUBT =
  "This is argued about: some lists count 124, and others only the ones that still stand.";

export const madeUpSet = ({
  id = "lighthouse000001",
  ...change
}: Partial<ParentSet> = {}): ParentSet => ({
  id,
  title: "Lighthouses",
  topic: "Our trip to the lighthouse museum",
  kidIds: ["robin"],
  status: "given",
  version: 1,
  createdAt: 1,
  questions: WRITTEN.map((one, i) => ({
    ...one,
    id: `set-${id}-${i + 1}`,
  })),
  isChecked: true,
  isDeleting: false,
  ...change,
});

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** null: it isn't about sets. */
export async function answerSets(
  stub: SetsStub,
  method: string,
  path: string,
  body: unknown
): Promise<object | null> {
  const match = /^\/parent\/sets(?:\/(\w+))?(?:\/(\w+))?$/.exec(path);
  if (!match) return null;
  const [, id, more] = match;
  const found = stub.sets.find((set) => set.id === id);
  const put = (set: ParentSet) => {
    stub.sets = [set, ...stub.sets.filter((one) => one.id !== set.id)];
    return { set };
  };
  if (id === undefined) return { sets: stub.sets };
  if (stub.noDraft && (id === "draft" || more === "check")) {
    return { error: "no_draft", reason: stub.noDraft };
  }
  if (more === "again" && found) {
    const { kidIds } = body as GiveAgain;
    const again = Object.fromEntries(kidIds.map((kidId) => [kidId, 5]));
    return put({ ...found, left: { ...found.left, ...again } });
  }
  if (id === "another") {
    await wait(stub.draftMs);
    return {
      question: card(
        "Why are lighthouses often painted in stripes?",
        "So sailors can tell them apart in the daytime.",
        { doubt: null }
      ),
    };
  }
  if (id === "draft") {
    await wait(stub.draftMs);
    const { id: setId, topic, kidId } = body as DraftRequest;
    return put(
      madeUpSet({
        ...{ id: setId, topic, kidIds: [kidId] },
        ...{ status: "draft", version: 0, isChecked: false },
      })
    );
  }
  if (more === "check" && found) {
    const questions = found.questions.map((one, i) => ({
      ...one,
      doubt: i === 2 ? DOUBT : null,
    }));
    return put({ ...found, questions, isChecked: true });
  }
  if (method === "DELETE") {
    stub.sets = stub.sets.filter((set) => set.id !== id);
    return {};
  }
  if (method === "POST") {
    const change = body as SetChange;
    stub.saved.push(change);
    return put(
      madeUpSet({ ...change, id, version: change.version + 1, status: "given" })
    );
  }
  return found ? { set: found } : null;
}
