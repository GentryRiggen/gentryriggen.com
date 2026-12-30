import { act, fireEvent, render, screen } from "@testing-library/react";
import { newClimber } from "@/lib/quiz/games/ledges/climber";
import { LADDER } from "@/lib/quiz/games/ledges/facts";
import { climbsInMemory, type ClimbKeep } from "@/lib/quiz/games/ledges/saved";
import { seeded } from "@/lib/quiz/games/ledges/testing/bot";
import Ledges from "../ledges/Ledges";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const wait = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const asked = () =>
  document.querySelector("[data-sum]")!.getAttribute("data-sum")!;

/** What goes in the gap. */
function answer() {
  const [a, op, b, , total] = asked().split(" ");
  if (b === "?") return Number(total) - Number(a);
  const [x, y] = [Number(a), Number(b)];
  return { "+": x + y, "−": x - y, "×": x * y, "÷": x / y }[op]!;
}
const ledges = () =>
  screen.getByRole("group", { name: "Ledges" }).querySelectorAll("button");
async function tap(isRight = true) {
  const one = [...ledges()].find(
    (ledge) =>
      (ledge.getAttribute("aria-label") === String(answer())) === isRight
  )!;
  // As a finger does it: a press, and then a click.
  fireEvent.pointerDown(one, { button: 0 });
  fireEvent.click(one);
  await wait(500);
}
const height = () =>
  Number(screen.getByTestId("ledges-dunno").getAttribute("data-height"));

function open(climbs: ClimbKeep = climbsInMemory()) {
  const say = jest.fn(() => Promise.resolve("finished" as const));
  const voice = { say, hush: jest.fn() };
  const onLeave = jest.fn();
  const view = render(
    <Ledges
      kidId="robin"
      climbs={climbs}
      voice={voice}
      random={seeded(5)}
      onLeave={onLeave}
    />
  );
  return { ...view, climbs, say, onLeave };
}

it("says how it goes the first time only, and one tap is one ledge", async () => {
  const { climbs, say, unmount } = open();
  expect(screen.getByText(/Tap the right answer/)).toBeInTheDocument();
  expect(say).toHaveBeenCalledWith("Tap the right answer, and up I jump!");
  await wait(700);
  await tap();
  expect(height()).toBe(1);
  expect(climbs.read("robin")).toMatchObject({
    asked: 1,
    best: 1,
    hasSeen: { hop: true },
  });
  unmount();
  const again = open(climbs);
  expect(screen.queryByText(/Tap the right answer/)).toBeNull();
  expect(again.say).not.toHaveBeenCalled();
});

it("can be played with a keyboard, or by VoiceOver", async () => {
  open();
  const right = [...ledges()].find(
    (ledge) => ledge.getAttribute("aria-label") === String(answer())
  )!;
  fireEvent.click(right);
  await wait(500);
  expect(height()).toBe(1);
});

it("shows the whole sum after a wrong one", async () => {
  open();
  await tap();
  const [sum, right] = [asked(), answer()];
  await tap(false);
  expect(asked()).toBe(sum);
  expect(screen.getByRole("heading")).toHaveTextContent(String(right));
  await wait(700);
  fireEvent.click(button("Go on"));
  expect(screen.queryByRole("button", { name: "Go on" })).toBeNull();
  expect(height()).toBe(0);
});

it("stops when the page is away, until they say so", async () => {
  open();
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: "hidden",
  });
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  Reflect.deleteProperty(document, "visibilityState");
  fireEvent.click(button("Carry on"));
  await tap();
  expect(height()).toBe(1);
});

it("keeps quiet when it is told to, and remembers", async () => {
  const climbs = climbsInMemory();
  climbs.write("robin", { ...newClimber(), isQuiet: true });
  const { say } = open(climbs);
  expect(say).not.toHaveBeenCalled();
  fireEvent.click(button("Sound"));
  await tap();
  expect(climbs.read("robin").isQuiet).toBe(false);
});

it("ends with something true, and goes again with one tap", async () => {
  const climbs = climbsInMemory();
  // They know the first sums, so the ink runs out as soon as they stop.
  const facts = Object.fromEntries(
    [...LADDER[0].ids, ...LADDER[1].ids].map((id, at) => [
      id,
      { right: 3, ms: 1_000, at },
    ])
  );
  const known = { isFound: true, rung: 2, pace: 1_000, facts };
  climbs.write("robin", { ...newClimber(), ...known });
  const { say, onLeave, container } = open(climbs);
  for (let i = 0; i < 4; i += 1) await tap();
  for (let i = 0; i < 9 && !screen.queryByText("Again"); i += 1) {
    await wait(4_000);
    if (!screen.queryByText("Again") && i < 8) await tap();
  }
  const { best } = climbs.read("robin");
  expect(screen.getByRole("heading")).toHaveTextContent(`${best} ledge`);
  expect(say).toHaveBeenLastCalledWith(
    expect.stringContaining(`${best} ledge`)
  );
  expect(container).not.toHaveTextContent(
    /point|coin|streak|%|second|minute|score|level|test/i
  );
  await wait(600);
  fireEvent.click(button("Again"));
  expect(height()).toBe(0);
  fireEvent.click(button("Stop for now"));
  expect(onLeave).toHaveBeenCalled();
});
