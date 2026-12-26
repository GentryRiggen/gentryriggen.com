import { pickVoice } from "../speech";

const voice = (name: string, lang = "en-US", voiceURI = name) =>
  ({
    name,
    lang,
    voiceURI,
    localService: true,
    default: false,
  }) as SpeechSynthesisVoice;

describe("the reading voice", () => {
  it("takes a downloaded iPad voice, known only by its address", () => {
    const voices = [
      voice("Samantha", "en-US", "com.apple.voice.compact.en-US.Samantha"),
      voice("Zoe", "en-US", "com.apple.voice.premium.en-US.Zoe"),
      voice("Ava", "en-US", "com.apple.voice.enhanced.en-US.Ava"),
    ];
    expect(pickVoice(voices)?.name).toBe("Zoe");
  });

  it("never picks a joke or a robot", () => {
    const voices = [
      voice("Bubbles"),
      voice("Flo (English (US))", "en-US", "com.apple.eloquence.en-US.Flo"),
      voice("Daniel", "en-GB", "com.apple.voice.compact.en-GB.Daniel"),
    ];
    expect(pickVoice(voices)?.name).toBe("Daniel");
  });

  it("prefers Samantha when nothing better is there", () => {
    const voices = [
      voice("Aaron", "en-US"),
      voice("Karen", "en-AU"),
      voice("Samantha", "en-US"),
    ];
    expect(pickVoice(voices)?.name).toBe("Samantha");
  });

  it("has nothing to say without an English voice", () => {
    expect(pickVoice([voice("Thomas", "fr-FR")])).toBeNull();
  });
});
