import {
  emptySave,
  hasStyled,
  parseSaveSalvaging,
  styleOf,
  withStyle,
  withStyled,
} from "../save";

const parseSave = (raw: unknown) => parseSaveSalvaging(raw)?.save ?? null;
const newSave = emptySave;
import {
  DEFAULT_FUNNEL,
  DEFAULT_NAME,
  NAME_MAX,
  cleanMark,
  cleanName,
  finalName,
  parseStyle,
  tidyStyle,
  type ShipStyle,
} from "../style";

const STYLE: ShipStyle = {
  name: { text: "MAX & LEO!", font: "fancy", color: "red", big: true },
  funnel: {
    pattern: "candy",
    body: "blue",
    trim: "white",
    mark: { text: "ML", shape: "heart", color: "white", badge: "red" },
  },
};

describe("names and funnel letters as typed", () => {
  it("keeps letters, digits and a little punctuation, nothing else", () => {
    expect(cleanName("  Super<b>  Leo 🚢")).toBe("Superb Leo ");
    expect(finalName("  Super  Leo ")).toBe("Super Leo");
    expect(cleanName("A".repeat(40))).toHaveLength(NAME_MAX);
  });

  it("funnel letters are up to three capitals or digits", () => {
    expect(cleanMark("ab1d")).toBe("AB1");
    expect(cleanMark("x-y")).toBe("XY");
  });
});

describe("parseStyle", () => {
  it("reads back what it wrote", () => {
    expect(parseStyle(JSON.parse(JSON.stringify(STYLE)))).toEqual(STYLE);
  });

  it("drops a broken part on its own, never the rest", () => {
    const broken = {
      name: { ...STYLE.name, font: "comic-sans" },
      funnel: STYLE.funnel,
    };
    expect(parseStyle(broken)).toEqual({ funnel: STYLE.funnel });
    const badMark = {
      funnel: { ...STYLE.funnel, mark: { text: "A", shape: "skull" } },
    };
    expect(parseStyle(badMark)?.funnel?.mark).toBeNull();
    expect(parseStyle("nope")).toBeNull();
    expect(parseStyle({ name: 3 })).toBeNull();
  });

  it("cleans a stored name that slipped past the studio", () => {
    const sneaky = { name: { ...STYLE.name, text: "<script>LEO" } };
    expect(parseStyle(sneaky)?.name?.text).toBe("scriptLEO");
  });
});

describe("tidyStyle", () => {
  it("drops the parts that change nothing", () => {
    expect(
      tidyStyle({ name: DEFAULT_NAME, funnel: DEFAULT_FUNNEL })
    ).toBeNull();
    expect(tidyStyle({ name: DEFAULT_NAME, funnel: STYLE.funnel })).toEqual({
      funnel: STYLE.funnel,
    });
  });
});

describe("the save", () => {
  it("keeps each ship's style and gives it back after a reload", () => {
    let save = withStyle(newSave(), "titanic", STYLE);
    save = withStyled(save);
    const back = parseSave(JSON.parse(JSON.stringify(save)));
    expect(back && styleOf(back, "titanic")).toEqual(STYLE);
    expect(back && styleOf(back, "icon")).toBeNull();
    expect(back && hasStyled(back)).toBe(true);
  });

  it("Back to real forgets her style", () => {
    const save = withStyle(
      withStyle(newSave(), "titanic", STYLE),
      "titanic",
      null
    );
    expect(save.styleByShip).toBeUndefined();
  });

  it("an older save without styles loads as before", () => {
    const save = parseSave(JSON.parse(JSON.stringify(newSave())));
    expect(save && styleOf(save, "titanic")).toBeNull();
    expect(save && hasStyled(save)).toBe(false);
  });

  it("drops a style for a ship it does not know", () => {
    const raw = {
      ...newSave(),
      styleByShip: { queen_mary: STYLE, titanic: STYLE },
    };
    const save = parseSave(JSON.parse(JSON.stringify(raw)));
    expect(save?.styleByShip).toEqual({ titanic: STYLE });
  });
});
