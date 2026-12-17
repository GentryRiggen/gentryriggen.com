import { act, render, screen } from "@testing-library/react";
import { setSpeaker, type Spoken } from "../audio/commanderVoice";
import SpokenText from "../commander/SpokenText";
import { useSpokenLine } from "../commander/useSpokenLine";

const LINE = "Nice Walker. Six bucks.";

interface SaysProps {
  line?: string;
  isOnce?: boolean;
}

function Says({ line = LINE, isOnce = false }: SaysProps) {
  const spoken = useSpokenLine("brix", line, { isOnce });
  return (
    <p data-testid="line" data-done={spoken.isDone}>
      <SpokenText text={line} shown={spoken.shown} />
    </p>
  );
}

/** What is out: the rest holds its place, unseen. */
const out = () => screen.getByTestId("line").firstChild?.textContent;

describe("a line and its voice", () => {
  let at: number | null = null;
  const speak = jest.fn((): Spoken => ({
    file: "/brix.mp3",
    seconds: 2,
    starts: [0.1, 0.4, 1, 1.3],
    heard: () => at,
  }));
  beforeEach(() => {
    jest.useFakeTimers();
    speak.mockClear();
    at = null;
    setSpeaker({
      speak,
      load() {},
      hush() {},
      setPace() {},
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
});
