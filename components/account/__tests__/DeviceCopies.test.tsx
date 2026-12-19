import { fireEvent, render, screen } from "@testing-library/react";
import { ownerKey } from "@/lib/account/keys";
import DeviceCopies from "../DeviceCopies";

const claimDeviceGame = jest.fn();
jest.mock("../cloudSync", () => ({
  claimDeviceGame: (...args: unknown[]) => claimDeviceGame(...args),
  isElsewhere: () => true,
  restoreCopy: () => true,
}));

beforeEach(() => {
  window.localStorage.clear();
  claimDeviceGame.mockClear();
  window.localStorage.setItem(ownerKey("flamelings"), "brother");
});

it("asks before bringing another account's game over, saying what comes with it", () => {
  render(<DeviceCopies slug="flamelings" uid="sister" hasCloudSave={false} />);
  fireEvent.click(screen.getByTestId("account-claim-flamelings"));
  expect(claimDeviceGame).not.toHaveBeenCalled();
  expect(screen.getByText(/leaderboard or a friend card/)).toBeInTheDocument();
  fireEvent.click(screen.getByText("Cancel"));
  expect(claimDeviceGame).not.toHaveBeenCalled();
  fireEvent.click(screen.getByTestId("account-claim-flamelings"));
  fireEvent.click(screen.getByTestId("account-claim-confirm-flamelings"));
  expect(claimDeviceGame).toHaveBeenCalledWith("flamelings");
  expect(
    screen.getByTestId("account-copy-done-flamelings")
  ).toBeInTheDocument();
});
