import type { Link } from "../link";

/** Two ends of a wire in one place, with a clock of its own and its faults. */
export interface Weather {
  /** Milliseconds on the way, and how much more it may be. */
  lag: number;
  jitter: number;
  /** Of the quick words, how many never come. */
  loss: number;
}

export class FakeTime {
  now = 0;
  private soon: { at: number; n: number; run: () => void }[] = [];
  private n = 0;
  readonly read = () => this.now;
  after(ms: number, run: () => void): void {
    this.soon.push({ at: this.now + ms, n: (this.n += 1), run });
  }
  advance(ms: number): void {
    const end = this.now + ms;
    for (;;) {
      this.soon.sort((a, b) => a.at - b.at || a.n - b.n);
      const first = this.soon[0];
      if (!first || first.at > end) break;
      this.soon.shift();
      this.now = first.at;
      first.run();
    }
    this.now = end;
  }
}

export class FakeLink implements Link {
  onSure: (text: string) => void = () => {};
  onQuick: (text: string) => void = () => {};
  onLost: () => void = () => {};
  isOpen = true;
  other!: FakeLink;
  sent = { words: 0, most: 0, chars: 0 };
  private clear = 0;
  constructor(
    private readonly time: FakeTime,
    readonly weather: Weather,
    private readonly chance: () => number
  ) {}
  private count(text: string) {
    this.sent.words += 1;
    this.sent.chars += text.length;
    this.sent.most = Math.max(this.sent.most, text.length);
  }
  private delay = () => this.weather.lag + this.chance() * this.weather.jitter;
  sure(text: string): void {
    if (!this.isOpen) return;
    // In order, however long one of them takes.
    this.clear = Math.max(this.clear, this.time.now + this.delay());
    this.time.after(this.clear - this.time.now, () => {
      if (this.other.isOpen) this.other.onSure(text);
    });
  }
  quick(text: string): void {
    if (!this.isOpen) return;
    this.count(text);
    if (this.chance() < this.weather.loss) return;
    this.time.after(this.delay(), () => {
      if (this.other.isOpen) this.other.onQuick(text);
    });
  }
  /** Nothing gets through any more, and nobody says so. */
  cut(): void {
    this.weather.loss = 1;
    this.sure = () => {};
  }
  close(): void {
    this.isOpen = false;
  }
}

export function wire(
  time: FakeTime,
  chance: () => number,
  weather: Partial<Weather> = {}
): [FakeLink, FakeLink] {
  const all = () => ({ lag: 15, jitter: 0, loss: 0, ...weather });
  const a = new FakeLink(time, all(), chance);
  const b = new FakeLink(time, all(), chance);
  a.other = b;
  b.other = a;
  return [a, b];
}
