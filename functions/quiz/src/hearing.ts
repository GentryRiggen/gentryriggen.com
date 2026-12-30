/** Speech to words. Whichever does it, nothing else knows which. */
export interface Transcriber {
  /** Done when `transcribe` can start at once. */
  warm(): Promise<void>;
  /**
   * The words, exactly as they came. It gives up in time by itself, and is
   * never told what the answer or the passage is.
   */
  transcribe(wav: Buffer): Promise<string>;
}

/** Says what kind of failure it was, and never what was said. */
export class HearingError extends Error {
  readonly name = "HearingError";
  constructor(readonly code: string) {
    super(code);
  }
}
