import { browserEnv, isRealBrowser } from "@/lib/firebase/appCheck";
import { MOST_WORDS } from "./seal";

/**
 * One wire between two devices: a WebRTC connection with two channels and no
 * sound or picture. `sure` is for what must arrive, in order; `quick` is for
 * where everybody is, where a late word is worth less than none.
 *
 * Offers and answers go once, whole, with every address in them, because each
 * trip through the database takes longer than finding the addresses does.
 */

export interface Link {
  sure(text: string): void;
  quick(text: string): void;
  onSure: (text: string) => void;
  onQuick: (text: string) => void;
  /** It broke, or the other side shut it. Never after `close`. */
  onLost: () => void;
  /** Open, as far as anybody knows. */
  readonly isOpen: boolean;
  close(): void;
}

/** STUN tells a device its own address from outside. It hears nothing else. */
const STUN: RTCIceServer[] = [
  { urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] },
];
/** As long as anybody looks for addresses. */
const GATHER_MS = 1800;
/**
 * With one from in here and one from outside, the rest (another network, IPv6)
 * come at once. Both: in one house the one from in here is what matters, and
 * Safari can be slow to hand over the name it hides that behind.
 */
const LATER_MS = 250;
/** Offered and answered, and still nothing: it can't be done from here. */
export const OPEN_MS = 12_000;
/** More than a picture of a whole game; anything longer is not ours. */
const MOST_TEXT = 200_000;
/** A device that has fallen behind gets fewer words, not older ones. */
const BEHIND = 64_000;

/** Safari lets go of a connection that only its own events hold on to. */
const alive = new Set<PeerLink>();

/** Ours: one data channel line, no sound, no picture, no more than that. */
export function isOurs(sdp: string, type: "offer" | "answer"): boolean {
  const lines = sdp.split(/\r?\n/).filter((l) => l.startsWith("m="));
  return (
    sdp.length <= MOST_WORDS &&
    sdp.startsWith("v=0") &&
    lines.length === 1 &&
    lines[0].startsWith("m=application ") &&
    (type === "offer" || /a=setup:(active|passive)/.test(sdp))
  );
}

export const canConnect = (): boolean =>
  typeof RTCPeerConnection !== "undefined" &&
  typeof crypto !== "undefined" &&
  crypto.subtle !== undefined;

export class PeerLink implements Link {
  onSure: (text: string) => void = () => {};
  onQuick: (text: string) => void = () => {};
  onLost: () => void = () => {};
  private readonly pc: RTCPeerConnection;
  private readonly sureLine: RTCDataChannel;
  private readonly quickLine: RTCDataChannel;
  private isShut = false;
  private settle: (isOpen: boolean) => void = () => {};
  /** Whether it ever opened. */
  readonly opened: Promise<boolean>;

  constructor(servers?: RTCIceServer[]) {
    this.pc = new RTCPeerConnection({
      iceServers: servers ?? (isRealBrowser(browserEnv()) ? STUN : []),
    });
    // Both sides know of both, so neither has to be told.
    this.sureLine = this.pc.createDataChannel("sure", {
      negotiated: true,
      id: 0,
    });
    this.quickLine = this.pc.createDataChannel("quick", {
      negotiated: true,
      id: 1,
      ordered: false,
      maxRetransmits: 0,
    });
    this.opened = new Promise((resolve) => (this.settle = resolve));
    const onOpen = () => {
      if (this.isOpen) this.settle(true);
    };
    const hear = (line: RTCDataChannel, tell: (text: string) => void) => {
      line.onopen = onOpen;
      line.onclose = () => this.lose();
      line.onmessage = ({ data }: MessageEvent<unknown>) => {
        if (
          typeof data === "string" &&
          data.length <= MOST_TEXT &&
          !this.isShut
        )
          tell(data);
      };
    };
    hear(this.sureLine, (t) => this.onSure(t));
    hear(this.quickLine, (t) => this.onQuick(t));
    this.pc.onconnectionstatechange = () => {
      const { connectionState: is } = this.pc;
      if (is === "failed" || is === "closed") this.lose();
    };
    alive.add(this);
  }

  get isOpen(): boolean {
    return (
      !this.isShut &&
      this.sureLine.readyState === "open" &&
      this.quickLine.readyState === "open"
    );
  }

  /** Every address this device can be found at, or as many as come in time. */
  private gathered(): Promise<string> {
    const { pc } = this;
    return new Promise((resolve) => {
      let later: ReturnType<typeof setTimeout> | undefined;
      const kinds = new Set<string>();
      const done = () => {
        clearTimeout(most);
        clearTimeout(later);
        pc.onicecandidate = null;
        pc.onicegatheringstatechange = null;
        resolve(pc.localDescription?.sdp ?? "");
      };
      const most = setTimeout(done, GATHER_MS);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === "complete") done();
      };
      pc.onicecandidate = ({ candidate }) => {
        if (candidate === null) done();
        else {
          kinds.add(/ typ (\w+)/.exec(candidate.candidate)?.[1] ?? "");
          if (kinds.has("host") && kinds.has("srflx"))
            later ??= setTimeout(done, LATER_MS);
        }
      };
      if (pc.iceGatheringState === "complete") done();
    });
  }

  async offer(): Promise<string> {
    const found = this.gathered();
    await this.pc.setLocalDescription(await this.pc.createOffer());
    return found;
  }

  /** Takes an offer and answers it; null if it isn't one of ours. */
  async answer(offer: string): Promise<string | null> {
    if (!isOurs(offer, "offer")) return null;
    try {
      await this.pc.setRemoteDescription({ type: "offer", sdp: offer });
      const found = this.gathered();
      await this.pc.setLocalDescription(await this.pc.createAnswer());
      this.hurry();
      return await found;
    } catch {
      return null;
    }
  }

  async accept(answer: string): Promise<boolean> {
    if (!isOurs(answer, "answer")) return false;
    try {
      await this.pc.setRemoteDescription({ type: "answer", sdp: answer });
      this.hurry();
      return true;
    } catch {
      return false;
    }
  }

  private hurry(): void {
    setTimeout(() => this.settle(this.isOpen), OPEN_MS);
  }

  sure(text: string): void {
    this.say(this.sureLine, text);
  }

  quick(text: string): void {
    if (this.quickLine.bufferedAmount < BEHIND) this.say(this.quickLine, text);
  }

  private say(line: RTCDataChannel, text: string): void {
    if (line.readyState !== "open") return;
    try {
      line.send(text);
    } catch {
      // It shut between the look and the word: `onLost` is on its way.
    }
  }

  private lose(): void {
    if (this.isShut) return;
    this.close();
    this.onLost();
  }

  close(): void {
    if (this.isShut) return;
    this.isShut = true;
    this.settle(false);
    alive.delete(this);
    this.pc.close();
  }
}
