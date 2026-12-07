export interface CareerStop {
  company: string;
  role: string;
  summary: string;
  current?: boolean;
}

/** Newest first. Kept in step with the GitHub profile README. */
export const CAREER: readonly CareerStop[] = [
  {
    company: "John Burns Research and Consulting",
    role: "Director of Software Engineering",
    summary:
      "Leading the team that's rebuilding the platform and bringing AI into it. Still writing code most days.",
    current: true,
  },
  {
    company: "Lucra Sports",
    role: "Backend Lead",
    summary: "Led the backend for a multi-tenant sports-contest platform.",
  },
  {
    company: "Side",
    role: "Payments Team Lead",
    summary: "Led 10+ engineers building payments for a real-estate platform.",
  },
  {
    company: "IMS Global / 1EdTech",
    role: "Lead Engineer",
    summary:
      "Led a full platform rewrite and grew the team from 2 engineers to 9. Moved 500 files to TypeScript and raised accessibility scores from ~30% to 93–100%.",
  },
  {
    company: "Church Community Builder",
    role: "Lead Engineer",
    summary:
      "Shipped its first iOS and Android apps, used by ~50k people a month.",
  },
  {
    company: "TrainHeroic",
    role: "Senior Engineer",
    summary: "Took a fitness startup's web stack mobile.",
  },
  {
    company: "Lockheed Martin",
    role: "Software Engineer",
    summary: "Defense software by day. Shipped my own App Store app by night.",
  },
  {
    company: "Progressive Insurance",
    role: "IT Analyst",
    summary: "Where it started: the data center.",
  },
];
