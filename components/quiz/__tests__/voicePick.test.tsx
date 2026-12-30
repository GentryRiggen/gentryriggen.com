import { fireEvent, render, screen } from "@testing-library/react";
import { THIS_IS_ME } from "@/lib/quiz/client/notes";
import { saveVoiceFor, voiceFor } from "@/lib/quiz/client/voiceChoice";
import { CAST, DEFAULT_VOICE } from "@/lib/quiz/voice/cast";
import VoicePick from "../VoicePick";

beforeEach(() => localStorage.clear());
afterEach(() => jest.restoreAllMocks());

it("lets a child hear a voice, and keeps the one they tapped last", () => {
  const voice = {
    say: jest.fn(async () => "finished" as const),
    hush: jest.fn(),
    forKid: jest.fn(),
  };
  render(<VoicePick kidId="robin" voice={voice} />);
  const [high, low] = [CAST.woman.label, CAST.man.label].map((name) =>
    screen.getByRole("button", { name })
  );
  expect(high).toHaveAttribute("aria-pressed", "true");
  // A tap that was meant for the screen before does nothing.
  fireEvent.click(low);
  expect(voice.say).not.toHaveBeenCalled();
  const later = Date.now() + 1_000;
  jest.spyOn(Date, "now").mockReturnValue(later);
  fireEvent.click(low);
  expect(low).toHaveAttribute("aria-pressed", "true");
  expect(high).toHaveAttribute("aria-pressed", "false");
  // The voice changes before it speaks, and it speaks inside the tap.
  expect(voice.forKid.mock.invocationCallOrder[0]).toBeLessThan(
    voice.say.mock.invocationCallOrder[0]
  );
  expect(voice.say).toHaveBeenCalledWith(THIS_IS_ME);
  expect(voiceFor("robin")).toBe("man");
  expect(voiceFor("sky")).toBe(DEFAULT_VOICE);
});

it("is the usual voice again if what was kept is no voice", () => {
  saveVoiceFor("robin", "man");
  localStorage.setItem("dunno:voice:robin", "a dragon");
  expect(voiceFor("robin")).toBe(DEFAULT_VOICE);
});
