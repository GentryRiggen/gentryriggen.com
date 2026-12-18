import { act, fireEvent, render, screen } from "@testing-library/react";
import { setSpeaker, type Spoken } from "../audio/commanderVoice";
import SpokenText from "../commander/SpokenText";
import { useSpokenLine } from "../commander/useSpokenLine";

const LINE = "Nice Walker. Six bucks.";

interface SaysProps {
  line?: string;
  isOnce?: boolean;
  isRunning?: boolean;
}

function Says({ line = LINE, isOnce = false, isRunning = true }: SaysProps) {
  const spoken = useSpokenLine("brix", line, { isOnce, isRunning });
  return (
    <>
      <p data-testid="line" data-done={spoken.isDone} onClick={spoken.finish}>
        <SpokenText text={line} shown={spoken.shown} />
      </p>
      <button type="button" data-testid="reveal" onClick={spoken.reveal}>
        Whole
      </button>
    </>
  );
}

/** What is out: the rest holds its place, unseen. */
const out = () => screen.getByTestId("line").firstChild?.textContent;

describe("a line and its voice", () => {
  let at: number | null = null;
  const hush = jest.fn();
  const speak = jest.fn((): Spoken => ({
    file: "/brix.mp3",
    seconds: 2,
    starts: [0.1, 0.4, 1, 1.3],
    heard: () => at,
  }));
  beforeEach(() => {
    jest.useFakeTimers();
    speak.mockClear();
    hush.mockClear();
    at = null;
    setSpeaker({
      speak,
      load() {},
      hush,
      isTalking: () => false,
    });
  });
  afterEach(() => {
    setSpeaker(null);
    jest.useRealTimers();
  });
  const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));

  it("shows each word as it is heard", () => {
    render(<Says />);
    wait(300);
    expect(screen.getByTestId("line")).toHaveAttribute("data-done", "false");
    at = 0.9;
    wait(40);
    expect(out()).toBe("Nice Walker.");
    at = 2.1;
    wait(40);
    expect(out()).toBe(LINE);
    expect(screen.getByTestId("line")).toHaveAttribute("data-done", "true");
  });

  it("types it out if the voice never comes, or there isn't one", () => {
    const { unmount } = render(<Says />);
    wait(5000);
    expect(out()).toBe(LINE);
    unmount();
    setSpeaker(null);
    render(<Says />);
    wait(2000);
    expect(out()).toBe(LINE);
    expect(screen.getByTestId("line")).toHaveAttribute("data-done", "true");
  });

  it("says a line marked once only once", () => {
    const line = "Six bucks. Final offer.";
    const first = render(<Says line={line} isOnce />);
    at = 0.9;
    wait(40);
    first.unmount();
    render(<Says line={line} isOnce />);
    wait(2000);
    expect(speak).toHaveBeenCalledTimes(1);
    expect(out()).toBe(line);
  });

  it("a tap (finish) shows it whole and cuts the voice there (0.64.0)", () => {
    render(<Says />);
    at = 0.5;
    wait(40);
    expect(out()).not.toBe(LINE);
    fireEvent.click(screen.getByTestId("line"));
    expect(hush).toHaveBeenCalledTimes(1);
    expect(out()).toBe(LINE);
    expect(screen.getByTestId("line")).toHaveAttribute("data-done", "true");
  });

  it("reveal shows it whole and the voice carries on (0.65.3)", () => {
    render(<Says />);
    at = 0.5;
    wait(40);
    expect(out()).not.toBe(LINE);
    fireEvent.click(screen.getByTestId("reveal"));
    expect(out()).toBe(LINE);
    expect(hush).not.toHaveBeenCalled();
    // Still being said: over only once the voice is.
    expect(screen.getByTestId("line")).toHaveAttribute("data-done", "false");
    at = 2.1;
    wait(40);
    expect(screen.getByTestId("line")).toHaveAttribute("data-done", "true");
    expect(out()).toBe(LINE);
  });

  it("finishing a line already said leaves whoever talks next alone", () => {
    render(<Says />);
    at = 2.1;
    wait(40);
    fireEvent.click(screen.getByTestId("line"));
    expect(hush).not.toHaveBeenCalled();
  });

  it("a line finished before it began is never said", () => {
    const { rerender } = render(<Says isRunning={false} />);
    fireEvent.click(screen.getByTestId("line"));
    rerender(<Says isRunning />);
    wait(2000);
    expect(speak).not.toHaveBeenCalled();
    expect(out()).toBe(LINE);
  });
});
