import { act, fireEvent, render, screen } from "@testing-library/react";
import { OPENING, readingMs } from "@/lib/hardpoint/walker/origin";
import { paced } from "@/lib/hardpoint/voice/pace";
import { filmAudio, narratorSetting } from "../../audio/filmAudio";
import { GUARD_MS } from "../../cinema/useBeats";
import { setPilotBody } from "../../pilot";
import OpeningFilm from "../OpeningFilm";
import {
  AFTER_VOICE_MS,
  beatMs,
  CARD_MS,
  filmBeats,
  openingBeat,
  readingBeatMs,
} from "../opening/shots";
import { UNHEARD_MS } from "../opening/useFilmSound";

const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));
const scene = () => screen.getByTestId("hp-field");
const srcs = () =>
  Array.from(
    scene().querySelectorAll("img"),
    (img) => img.getAttribute("src") ?? ""
  );

function reduceMotion(isOn: boolean) {
  (window.matchMedia as jest.Mock).mockImplementation((query: string) => ({
    matches: isOn && query.includes("reduce"),
    media: query,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    addListener: jest.fn(),
    removeListener: jest.fn(),
  }));
}

describe("the opening (0.87.0)", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    window.localStorage.clear();
    narratorSetting.resetMemory();
    setPilotBody("her");
    reduceMotion(false);
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("opens on the first footfall, under its card", () => {
    render(<OpeningFilm onDone={jest.fn()} />);
    expect(scene()).toHaveAttribute("data-beat-at", "step");
    expect(screen.getByTestId("hp-film-card")).toHaveTextContent("Year one");
    expect(screen.getByTestId("hp-field-go")).toBeDisabled();
  });

  it("goes on by itself, a line at reading pace with no voice", () => {
    render(<OpeningFilm onDone={jest.fn()} />);
    wait(openingBeat("step").ms!);
    expect(scene()).toHaveAttribute("data-beat-at", "fog");
    expect(screen.getByTestId("hp-field-line")).toHaveTextContent(
      "For nineteen years, the war walked."
    );
    wait(beatMs(openingBeat("fog")));
    expect(scene()).toHaveAttribute("data-beat-at", "foot");
  });

  it("Skip goes to her, waiting; Climb in lights her eye and ends it", () => {
    const onDone = jest.fn();
    render(<OpeningFilm onDone={onDone} />);
    fireEvent.click(screen.getByTestId("hp-field-skip"));
    expect(scene()).toHaveAttribute("data-beat-at", "climb");
    const go = screen.getByTestId("hp-field-go");
    expect(go).toBeEnabled();
    // Held: a tap on the scene never climbs in for you.
    wait(GUARD_MS);
    fireEvent.click(scene());
    expect(scene()).toHaveAttribute("data-beat-at", "climb");
    fireEvent.click(go);
    expect(scene()).toHaveAttribute("data-beat-at", "lit");
    expect(onDone).not.toHaveBeenCalled();
    wait(openingBeat("lit").ms!);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("Escape skips to her too", () => {
    render(<OpeningFilm onDone={jest.fn()} />);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(scene()).toHaveAttribute("data-beat-at", "climb");
  });

  it("the speaker button turns the narrator off and on, remembered", () => {
    const hush = jest.spyOn(filmAudio(), "hush");
    render(<OpeningFilm onDone={jest.fn()} />);
    const voice = screen.getByTestId("hp-film-voice");
    expect(voice).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(voice);
    expect(voice).toHaveAttribute("aria-pressed", "false");
    expect(narratorSetting.get()).toBe(false);
    expect(window.localStorage.getItem("hardpoint:ui:narrator")).toBe("off");
    expect(hush).toHaveBeenCalled();
    // A button: it never moves the film on.
    expect(scene()).toHaveAttribute("data-beat-at", "step");
    fireEvent.click(voice);
    expect(narratorSetting.get()).toBe(true);
  });

  it("paints you as the player picked", () => {
    setPilotBody("him");
    render(<OpeningFilm onDone={jest.fn()} />);
    wait(openingBeat("step").ms!);
    expect(scene()).toHaveAttribute("data-beat-at", "fog");
    expect(srcs()).toEqual(
      expect.arrayContaining([expect.stringContaining("opening-fog-him-")])
    );
    fireEvent.click(screen.getByTestId("hp-field-skip"));
    expect(
      screen
        .getByTestId("hp-film-you")
        .querySelector("img")
        ?.getAttribute("src")
    ).toContain("opening-you-back-him");
  });

  it("shakes on the footfalls, and with less motion never", () => {
    const { unmount } = render(<OpeningFilm onDone={jest.fn()} />);
    wait(400);
    expect(scene().querySelector(".hp-op-shake")).not.toBeNull();
    unmount();
    reduceMotion(true);
    render(<OpeningFilm onDone={jest.fn()} />);
    expect(scene()).toHaveAttribute("data-film", "stills");
    wait(openingBeat("step").ms! + 1000);
    expect(scene().querySelector(".hp-op-shake")).toBeNull();
    expect(scene().querySelector(".hp-op-flash")).toBeNull();
  });

  it("plays the war, cuts it dead at 02:14, and fades out on leaving", () => {
    const music = jest.spyOn(filmAudio(), "music");
    const { unmount } = render(<OpeningFilm onDone={jest.fn()} />);
    expect(music).toHaveBeenLastCalledWith(
      "war",
      expect.any(Number),
      undefined
    );
    fireEvent.click(screen.getByTestId("hp-field-skip"));
    expect(music).toHaveBeenLastCalledWith("salt", 3, undefined);
    unmount();
    expect(music).toHaveBeenLastCalledWith(null, 1.5);
  });
});

describe("the opening, with the narrator", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    window.localStorage.clear();
    narratorSetting.resetMemory();
    reduceMotion(false);
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  const toFog = () => wait(openingBeat("step").ms!);

  it("holds a line as long as the voice takes", () => {
    jest
      .spyOn(filmAudio(), "narrate")
      .mockReturnValue({ seconds: 9, heard: () => 0.5 });
    render(<OpeningFilm onDone={jest.fn()} />);
    toFog();
    wait(readingBeatMs(openingBeat("fog")) + 500);
    expect(scene()).toHaveAttribute("data-beat-at", "fog");
    wait(9000 + AFTER_VOICE_MS);
    expect(scene()).toHaveAttribute("data-beat-at", "foot");
  });

  it("gives a line its reading time back when the voice never starts", () => {
    jest
      .spyOn(filmAudio(), "narrate")
      .mockReturnValue({ seconds: 9, heard: () => null });
    render(<OpeningFilm onDone={jest.fn()} />);
    toFog();
    wait(UNHEARD_MS);
    wait(readingBeatMs(openingBeat("fog")) - UNHEARD_MS + 50);
    expect(scene()).toHaveAttribute("data-beat-at", "foot");
  });

  it("waits for a line said late, once the sound comes", () => {
    let late:
      ((said: { seconds: number; heard: () => number }) => void) | undefined;
    jest
      .spyOn(filmAudio(), "narrate")
      .mockImplementation((_text, _delay, onLate) => {
        late = onLate;
        return null;
      });
    render(<OpeningFilm onDone={jest.fn()} />);
    toFog();
    wait(800);
    act(() => late?.({ seconds: 9, heard: () => 0.2 }));
    wait(readingBeatMs(openingBeat("fog")));
    expect(scene()).toHaveAttribute("data-beat-at", "fog");
    wait(9000 + AFTER_VOICE_MS);
    expect(scene()).toHaveAttribute("data-beat-at", "foot");
  });
});

describe("the opening and the keyboard", () => {
  it("takes focus from the page behind, and gives it back", () => {
    const behind = document.createElement("button");
    document.body.append(behind);
    behind.focus();
    const { unmount } = render(<OpeningFilm onDone={jest.fn()} />);
    expect(screen.getByTestId("hp-field")).toHaveFocus();
    unmount();
    expect(behind).toHaveFocus();
    behind.remove();
  });
});

describe("the opening's timing", () => {
  it("gives a line the voice's length, or its reading time, after its card", () => {
    const fog = openingBeat("fog");
    expect(beatMs(fog)).toBe(paced(readingMs(fog.line!)));
    expect(beatMs(fog, 4200)).toBe(4200);
    const march = openingBeat("march");
    expect(beatMs(march)).toBe(CARD_MS + paced(readingMs(march.line!)));
    // Spoken: as long as the voice, counted from when it was known.
    expect(beatMs(march, 5000)).toBe(5000);
  });

  it("holds on her until Climb in, then her eye", () => {
    const beats = filmBeats({});
    expect(beats.map((b) => b.id)).toEqual(OPENING.map((b) => b.id));
    expect(beats.find((b) => b.id === "climb")).toEqual({
      id: "climb",
      isHeld: true,
    });
    expect(beats.at(-1)).toEqual({ id: "lit", ms: 3700 });
    expect(beats.filter((b) => b.isLine)).toHaveLength(
      OPENING.filter((b) => b.line && b.id !== "climb").length
    );
  });
});
