import { act, fireEvent, render, screen } from "@testing-library/react";
import Album from "../Album";

/**
 * The album (1.59): a storage that will not open says so (never "No
 * photos yet"), and closing hands focus back to My photos.
 */

const mockList = jest.fn();
jest.mock("@/lib/shipwreck/photo/album", () => ({
  photoAlbum: () => ({ list: mockList, remove: jest.fn(), count: jest.fn() }),
}));

afterEach(() => {
  jest.useRealTimers();
  document.body.innerHTML = "";
});

describe("Album", () => {
  it("says it could not open the photos when storage fails", async () => {
    mockList.mockRejectedValue(new Error("IndexedDB blocked"));
    render(<Album onClose={() => {}} />);
    expect(
      await screen.findByText(/couldn.t open your photos/i)
    ).toBeInTheDocument();
    expect(screen.queryByTestId("shipwreck-album-empty")).toBeNull();
  });

  it("says No photos yet when there are none", async () => {
    mockList.mockResolvedValue([]);
    render(<Album onClose={() => {}} />);
    expect(await screen.findByTestId("shipwreck-album-empty")).toBeVisible();
  });

  it("hands focus back to My photos on close", async () => {
    jest.useFakeTimers();
    mockList.mockResolvedValue([]);
    const opener = document.createElement("button");
    opener.dataset.testid = "shipwreck-photos-open";
    document.body.appendChild(opener);
    opener.focus();
    const onClose = jest.fn();
    const { unmount } = render(<Album onClose={onClose} />);
    expect(document.activeElement).toBe(
      screen.getByTestId("shipwreck-album-back")
    );
    fireEvent.click(screen.getByTestId("shipwreck-album-back"));
    expect(onClose).toHaveBeenCalled();
    unmount();
    act(() => {
      jest.runAllTimers();
    });
    expect(document.activeElement).toBe(opener);
  });
});
