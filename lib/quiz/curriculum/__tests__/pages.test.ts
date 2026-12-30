import { QUESTIONS } from "../index";
import { PAGES } from "../pages";

describe("Dunno's notebook", () => {
  it("has a page for every question, and no other", () => {
    expect(Object.keys(PAGES).sort()).toEqual(
      QUESTIONS.map((q) => q.id).sort()
    );
  });

  it.each(Object.entries(PAGES))("%s can be said aloud", (_, one) => {
    expect(one.page).toMatch(/^[A-Z0-9].*[.!]$/);
    expect(one.page.split(" ").length).toBeLessThanOrEqual(12);
    // It goes after "we'll come back to".
    expect(one.about).toMatch(/^[a-z0-9].*[^.!?]$/);
  });
});
