import type { Doodle } from "../doodles";

/** What a question leaves behind once it is over. */
export interface Page {
  /**
   * What it was about, to go after "you worked out", "ask about" or "we'll come
   * back to": "why the dog barked".
   */
  about: string;
  /**
   * What Dunno writes in his notebook, and says as the reason it is right: a
   * whole sentence of at most 12 words that makes sense with nothing around it.
   */
  page: string;
  doodle: Doodle;
}

/** One for every question, by id. */
export const PAGES: Record<string, Page> = {
  "word-reading-1-001": {
    about: "reading words with sh",
    page: "S and H together are at the end of fish.",
    doodle: "fish",
  },
  "word-reading-1-002": {
    about: "how to spot the word ship",
    page: "Ship starts with S and H.",
    doodle: "boat",
  },
  "word-reading-2-001": {
    about: "words with a sneaky e",
    page: "The e on the end of kite makes i say its name.",
    doodle: "kite",
  },
  "word-reading-5-001": {
    about: "telling long words apart",
    page: "Invisible has VIS in it, just like visit.",
    doodle: "book",
  },
  "word-reading-5-002": {
    about: "long words with tricky endings",
    page: "The end of celebration sounds like shun.",
    doodle: "cake",
  },
  "word-reading-6-001": {
    about: "words built from smaller parts",
    page: "Careless is care and less put together.",
    doodle: "blocks",
  },
  "read-aloud-1-001": {
    about: "reading the story of Zip the bug",
    page: "Zip the bug can hop on a hat.",
    doodle: "bug",
  },
  "read-aloud-2-001": {
    about: "reading the story of the dog on a sled",
    page: "The dog on the sled barks at all the trees.",
    doodle: "sled",
  },
  "read-aloud-5-001": {
    about: "reading the story of the old submarine",
    page: "The lights outside the submarine were jellyfish.",
    doodle: "whale",
  },
  "read-aloud-6-001": {
    about: "reading the story of the repair robot",
    page: "The repair robot works high above the Earth.",
    doodle: "robot",
  },
  "key-details-1-001": {
    about: "where the pup hid his bone",
    page: "Pip hid his bone in a sock.",
    doodle: "bone",
  },
  "key-details-1-002": {
    about: "what made the crab fall in",
    page: "A wave knocked the crab into the sea.",
    doodle: "crab",
  },
  "key-details-2-001": {
    about: "what the robot did after mopping",
    page: "The word next tells you what comes after.",
    doodle: "mop",
  },
  "key-details-5-001": {
    about: "how a spider breathes under water",
    page: "A water spider carries air down in a bubble.",
    doodle: "spider",
  },
  "key-details-6-001": {
    about: "what ended the Wright brothers' flying day",
    page: "A gust of wind flipped the Wright brothers' plane.",
    doodle: "plane",
  },
  "main-idea-1-001": {
    about: "what the bats, owls and foxes have in common",
    page: "Bats, owls and foxes are up at night.",
    doodle: "bat",
  },
  "main-idea-2-001": {
    about: "what the whole story of the ants is about",
    page: "Ants get big jobs done as a team.",
    doodle: "ant",
  },
  "main-idea-5-001": {
    about: "the main idea of the sunken ship story",
    page: "A sunken ship can turn into a home for sea life.",
    doodle: "boat",
  },
  "main-idea-5-002": {
    about: "the main idea about a cat's whiskers",
    page: "A cat's whiskers do many different jobs.",
    doodle: "paw",
  },
  "main-idea-6-001": {
    about: "why bees dance",
    page: "Bees dance to show the others where the flowers are.",
    doodle: "bee",
  },
  "vocabulary-1-001": {
    about: "what enormous means",
    page: "Enormous means very, very big.",
    doodle: "whale",
  },
  "vocabulary-2-001": {
    about: "what soaked means",
    page: "Soaked means very wet, all the way through.",
    doodle: "drop",
  },
  "vocabulary-2-002": {
    about: "what fragile means",
    page: "Fragile means easy to break.",
    doodle: "egg",
  },
  "vocabulary-5-001": {
    about: "what reluctant means",
    page: "Reluctant means you don't really want to do it.",
    doodle: "paw",
  },
  "vocabulary-6-001": {
    about: "what skeptical means",
    page: "Skeptical means you want to see some proof.",
    doodle: "house",
  },
  "inference-1-001": {
    about: "where the fox was going",
    page: "The bus and the book tell you Fox is going to school.",
    doodle: "bus",
  },
  "inference-2-001": {
    about: "what happened to the cake",
    page: "Crumbs on his nose mean the dog ate the cake.",
    doodle: "cake",
  },
  "inference-5-001": {
    about: "what the old robot did at night",
    page: "The robot was secretly cleaning the kitchen at night.",
    doodle: "robot",
  },
  "inference-5-002": {
    about: "who the old dog was waiting for",
    page: "A wagging tail means somebody he loves is home.",
    doodle: "paw",
  },
  "inference-6-001": {
    about: "what went wrong for the boy on the dock",
    page: "The boy was too late, and missed the ferry.",
    doodle: "boat",
  },
  "add-subtract-1-001": {
    about: "10 take away 7",
    page: "7 and 3 make 10.",
    doodle: "frame",
  },
  "place-value-1-001": {
    about: "which number is the most",
    page: "The number with the most tens is the biggest.",
    doodle: "bug",
  },
  "place-value-2-001": {
    about: "3 tens and 4 more",
    page: "3 tens and 4 more make 34.",
    doodle: "blocks",
  },
  "place-value-5-001": {
    about: "what the 8 in 582 is worth",
    page: "The 8 in 582 is worth 80.",
    doodle: "blocks",
  },
  "place-value-6-001": {
    about: "rounding to the nearest hundred",
    page: "367 is closer to 400 than to 300.",
    doodle: "plane",
  },
  "multiply-divide-5-001": {
    about: "4 rows of 6",
    page: "4 rows of 6 is 24.",
    doodle: "rows",
  },
  "word-problems-1-001": {
    about: "how many more bugs came",
    page: "5 and 3 more makes 8.",
    doodle: "bug",
  },
  "word-problems-5-001": {
    about: "3 boxes of 8, take away 5",
    page: "3 boxes of 8 is 24, and 5 less is 19.",
    doodle: "star",
  },
  "time-money-1-001": {
    about: "what 3 o'clock looks like",
    page: "At 3 o'clock the long hand points straight up.",
    doodle: "clock",
  },
  "time-money-2-001": {
    about: "telling half past seven",
    page: "When the long hand is halfway round, it's thirty.",
    doodle: "clock",
  },
  "fractions-5-001": {
    about: "whether a third or an eighth is more",
    page: "Fewer slices means each slice is bigger.",
    doodle: "pie",
  },
  "fractions-6-001": {
    about: "what is left when 3 eighths are full",
    page: "3 eighths full means 5 eighths empty.",
    doodle: "pie",
  },
  "science-1-001": {
    about: "why a duck has flat feet",
    page: "A duck's flat feet push the water like paddles.",
    doodle: "drop",
  },
  "science-2-001": {
    about: "why you can't see stars in the day",
    page: "The sun is so bright that it hides the stars.",
    doodle: "star",
  },
  "science-5-001": {
    about: "where the water in a dish goes",
    page: "The sun turns water into a gas you can't see.",
    doodle: "sun",
  },
  "places-people-1-001": {
    about: "how people sent news before phones",
    page: "Before phones, people sent news in letters.",
    doodle: "letter",
  },
  "places-people-5-001": {
    about: "why snowy places have steep roofs",
    page: "Snow slides off a steep roof before it gets too heavy.",
    doodle: "snow",
  },
  "places-people-6-001": {
    about: "why towns were built beside rivers",
    page: "A river gave a town water, fish and a way to travel.",
    doodle: "house",
  },
};
