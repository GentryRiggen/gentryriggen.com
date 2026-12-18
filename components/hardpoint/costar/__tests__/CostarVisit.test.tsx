import { act, fireEvent, render, screen } from "@testing-library/react";
import { COSTARS } from "@/lib/hardpoint/costar/costars";
import { setSpeaker } from "../../audio/commanderVoice";
import { GUARD_MS } from "../../cinema/useBeats";
import CostarVisit from "../CostarVisit";

const juno = COSTARS.juno;
const visit = juno.story[0];
const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));
const scene = () => screen.getByTestId("hp-costar");
const line = () => screen.getByTestId("hp-costar-line");
/** All of it out: nothing left waiting, unseen. */
const isWhole = () => line().querySelector("span") === null;

describe("a visit, told in beats (0.64.0)", () => {
  const hush = jest.fn();
  beforeEach(() => {
    jest.useFakeTimers();
    hush.mockClear();
    // Nothing recorded comes back: their lines are typed out.
    setSpeaker({
      speak: () => null,
      load() {},
      hush,
      isTalking: () => false,
    });
  });
  afterEach(() => {
    setSpeaker(null);
    jest.useRealTimers();
  });

  it("a tap shows their line whole; the choice waits; a tap ends the answer", () => {
    const onDone = jest.fn();
    render(<CostarVisit costar={juno} visit={visit} onDone={onDone} />);
    wait(GUARD_MS);
    expect(scene()).toHaveAttribute("data-beat-at", "say");
    expect(isWhole()).toBe(false);
    // The first tap shows it whole; the voice carries on; the next moves on.
    fireEvent.click(line());
    expect(isWhole()).toBe(true);
    expect(line()).toHaveTextContent(visit.say);
    expect(scene()).toHaveAttribute("data-beat-at", "say");
    expect(hush).not.toHaveBeenCalled();
    fireEvent.click(line());
    expect(scene()).toHaveAttribute("data-beat-at", "reply");
    // Taps don't choose for you.
    fireEvent.click(line());
    wait(60_000);
    expect(scene()).toHaveAttribute("data-beat-at", "reply");
    expect(screen.queryByTestId("hp-costar-done")).toBeNull();

    fireEvent.click(screen.getByTestId("hp-costar-reply-1"));
    expect(scene()).toHaveAttribute("data-beat-at", "answer");
    const answer = visit.replies[1].say;
    expect(line()).toHaveTextContent(answer);
    expect(isWhole()).toBe(false);
    fireEvent.click(line());
    expect(isWhole()).toBe(true);
    expect(scene()).toHaveAttribute("data-beat-at", "answer");
    fireEvent.click(line());
    expect(scene()).toHaveAttribute("data-beat-at", "bye");
    // The last beat: only its button ends the visit.
    fireEvent.click(line());
    expect(onDone).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("hp-costar-done"));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("their line comes out by itself if nobody taps", () => {
    render(<CostarVisit costar={juno} visit={visit} onDone={jest.fn()} />);
    wait(visit.say.length * 60 + 500);
    expect(isWhole()).toBe(true);
    expect(scene()).toHaveAttribute("data-beat-at", "reply");
  });

  it("with less motion, the line is all there but its beat lasts until it is said", () => {
    const media = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      ...media(query),
      matches: query.includes("reduce"),
    })) as typeof window.matchMedia;
    try {
      render(<CostarVisit costar={juno} visit={visit} onDone={jest.fn()} />);
      expect(isWhole()).toBe(true);
      wait(GUARD_MS);
      expect(scene()).toHaveAttribute("data-beat-at", "say");
      wait(visit.say.length * 60);
      expect(scene()).toHaveAttribute("data-beat-at", "reply");
    } finally {
      window.matchMedia = media;
    }
  });

  it("with less motion the line is out already: one tap moves on", () => {
    const media = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      ...media(query),
      matches: query.includes("reduce"),
    })) as typeof window.matchMedia;
    try {
      render(<CostarVisit costar={juno} visit={visit} onDone={jest.fn()} />);
      wait(GUARD_MS);
      fireEvent.click(line());
      expect(scene()).toHaveAttribute("data-beat-at", "reply");
    } finally {
      window.matchMedia = media;
    }
  });

  it("keys: Enter goes through her lines, says goodbye once it is up; Escape closes", () => {
    const onDone = jest.fn();
    const { unmount } = render(
      <CostarVisit costar={juno} visit={visit} onDone={onDone} />
    );
    const press = (key: string) => fireEvent.keyDown(window, { key });
    wait(GUARD_MS);
    press("Enter");
    press("Enter");
    expect(scene()).toHaveAttribute("data-beat-at", "reply");
    fireEvent.click(screen.getByTestId("hp-costar-reply-0"));
    press(" ");
    press("ArrowRight");
    expect(scene()).toHaveAttribute("data-beat-at", "bye");
    // Pressed through fast: not the goodbye it lands on.
    press("Enter");
    expect(onDone).not.toHaveBeenCalled();
    wait(GUARD_MS);
    press("Enter");
    expect(onDone).toHaveBeenCalledTimes(1);
    unmount();
    render(<CostarVisit costar={juno} visit={visit} onDone={onDone} />);
    wait(GUARD_MS);
    press("Escape");
    expect(onDone).toHaveBeenCalledTimes(2);
  });

  it("buttons belong to their beat: not pressable before it", () => {
    render(<CostarVisit costar={juno} visit={visit} onDone={jest.fn()} />);
    expect(screen.getByTestId("hp-costar-reply-0").className).toContain(
      "pointer-events-none"
    );
    wait(GUARD_MS);
    // Whole, then on to the choice.
    fireEvent.click(line());
    fireEvent.click(line());
    expect(scene()).toHaveAttribute("data-beat-at", "reply");
    // Up, and a moment later pressable: a quick second tap isn't a choice.
    expect(screen.getByTestId("hp-costar-reply-0").className).toContain(
      "pointer-events-none"
    );
    wait(500);
    expect(screen.getByTestId("hp-costar-reply-0").className).not.toContain(
      "pointer-events-none"
    );
  });
});
