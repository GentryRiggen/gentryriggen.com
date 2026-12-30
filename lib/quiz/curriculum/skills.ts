import type { SkillId, Subject } from "../types";

export const SKILLS: Record<SkillId, { subject: Subject; name: string }> = {
  "word-reading": { subject: "reading", name: "Word reading" },
  "read-aloud": { subject: "reading", name: "Reading aloud" },
  "key-details": { subject: "reading", name: "Finding details" },
  "main-idea": { subject: "reading", name: "Main idea" },
  vocabulary: { subject: "reading", name: "Word meaning" },
  inference: { subject: "reading", name: "Working it out" },
  "add-subtract": { subject: "math", name: "Adding and subtracting" },
  "place-value": { subject: "math", name: "Place value" },
  "multiply-divide": { subject: "math", name: "Multiplying and dividing" },
  "word-problems": { subject: "math", name: "Story problems" },
  "time-money": { subject: "math", name: "Time and money" },
  fractions: { subject: "math", name: "Fractions" },
  science: { subject: "world", name: "Science" },
  "places-people": { subject: "world", name: "Places and people" },
};
