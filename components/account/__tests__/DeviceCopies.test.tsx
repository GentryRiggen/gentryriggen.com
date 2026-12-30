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
  window.localStorage.setItem(ownerKey("planet-smasher"), "brother");
});

it("asks before bringing another account's game over, saying what comes with it", () => {
  render(
    <DeviceCopies slug="planet-smasher" uid="sister" hasCloudSave={false} />
  );
  fireEvent.click(screen.getByTestId("account-claim-planet-smasher"));
  expect(claimDeviceGame).not.toHaveBeenCalled();
  expect(screen.getByText(/leaderboard or a friend card/)).toBeInTheDocument();
  fireEvent.click(screen.getByText("Cancel"));
  expect(claimDeviceGame).not.toHaveBeenCalled();
  fireEvent.click(screen.getByTestId("account-claim-planet-smasher"));
  fireEvent.click(screen.getByTestId("account-claim-confirm-planet-smasher"));
  expect(claimDeviceGame).toHaveBeenCalledWith("planet-smasher");
  expect(
    screen.getByTestId("account-copy-done-planet-smasher")
  ).toBeInTheDocument();
});
