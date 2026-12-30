// eslint-disable-next-line @typescript-eslint/no-require-imports
const nextJest = require("next/jest");

const createJestConfig = nextJest({ dir: "./" });

// Run via `npm run test:quiz`: the quiz's function against the Firestore
// emulator (Java 21+). It needs functions/quiz's own packages installed.
module.exports = createJestConfig({
  testEnvironment: "node",
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/$1" },
  roots: ["<rootDir>/functions/quiz"],
  testMatch: ["<rootDir>/functions/quiz/__tests__/**/*.test.ts"],
  modulePathIgnorePatterns: ["<rootDir>/functions/quiz/dist/"],
  testTimeout: 30000,
  // Suites share one emulator and clear it between tests, so run them in turn.
  maxWorkers: 1,
});
