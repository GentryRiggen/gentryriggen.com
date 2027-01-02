import { fireEvent, render, screen } from "@testing-library/react";
import Done, { type Result } from "../Done";

const result: Result = {
  isWin: true,
  won: { never: true, fooled: true, home: false },
  line: "why-kin",
  photo: "data:image/jpeg;base64,",
};
const show = (change: Partial<Result>, hasNext = true) => {
  const on = { onAgain: jest.fn(), onNext: jest.fn(), onReplay: jest.fn() };
  render(<Done result={{ ...result, ...change }} hasNext={hasNext} {...on} />);
  return on;
};

it("is one photo, its flames and one line, and a tap plays it again", () => {
  const on = show({});
  expect(screen.getByTestId("result")).toHaveTextContent(
    "You looked just like the others!"
  );
  const flames = screen.getByTestId("flames");
  expect(flames).toHaveAttribute("data-lit", "2");
  expect(flames).toHaveAccessibleName(
    "2 of 3 flames. Never found. Fooled her."
  );
  fireEvent.click(screen.getByTestId("photo"));
  expect(on.onReplay).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByTestId("next"));
  expect(on.onNext).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId("again")).toBeVisible();
});

it("has one button when there is nowhere further to go, photo or none", () => {
  const on = show({ isWin: false, line: "end-caught", photo: null });
  expect(screen.queryByTestId("photo")).toBeNull();
  expect(screen.queryByTestId("next")).toBeNull();
  expect(screen.getByTestId("result")).toHaveTextContent("She found you!");
  fireEvent.click(screen.getByTestId("again"));
  expect(on.onAgain).toHaveBeenCalledTimes(1);
});
