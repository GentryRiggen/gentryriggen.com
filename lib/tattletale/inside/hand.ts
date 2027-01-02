import type { KindId } from "../types";
import {
  aim,
  faceFor,
  magnet,
  settle,
  slide,
  square,
  surfaceOf,
  wrap,
} from "./place";
import type { Ray, Turned } from "./solid";
import type { Pose, Room } from "./types";

/**
 * Your hands on the thing that you are. A finger drags it along whatever is
 * under it, and then it is helped: up against a wall, and with its back to
 * it. The small controls are for getting it just so, and nobody helps there.
 */
export class Hand {
  pose: Pose;
  kind: KindId;
  /** You have turned it yourself: from now on that is your business. */
  private isTurned = false;
  /** What faceFor said last, to turn it only when that changes. */
  private face: number | null = null;
  others: readonly Turned[] = [];

  constructor(
    private readonly room: Room,
    kind: KindId,
    pose: Pose
  ) {
    this.kind = kind;
    this.pose = { ...pose };
    this.face = faceFor(room, kind, pose);
  }

  /** Something else now, as near to there as it will go. */
  be(kind: KindId): boolean {
    const { room, others, pose } = this;
    const at =
      settle(room, others, kind, pose) ??
      settle(room, others, kind, { ...pose, on: room.shelves[0].id });
    // Too tall for that shelf: down in front of it.
    const tries = at
      ? [at]
      : [0.5, 0.9, 1.4].map((d) =>
          settle(room, others, kind, {
            ...pose,
            z: pose.z + d,
            on: room.shelves[0].id,
          })
        );
    const got = tries.find(Boolean) ?? settle(room, others, kind, room.start);
    if (!got) return false;
    this.kind = kind;
    this.isTurned = false;
    this.pose = got;
    this.face = null;
    this.turnToFace();
    return true;
  }

  private turnToFace(): void {
    const face = faceFor(this.room, this.kind, this.pose);
    if (face === this.face || this.isTurned) {
      this.face = face;
      return;
    }
    this.face = face;
    if (face === null) return;
    const at = settle(this.room, this.others, this.kind, {
      ...this.pose,
      turn: face,
    });
    if (at) this.pose = at;
  }

  /** A finger is pointing along there. */
  drag(r: Ray, gone: ReadonlySet<string>): void {
    const { room, others, kind, pose } = this;
    const want = aim(room, kind, pose, r, gone);
    if (!want) return;
    this.pose = slide(room, others, kind, pose, magnet(room, kind, want));
    this.turnToFace();
  }

  /** So far to the right and away from you, on what it stands on. */
  nudge(dx: number, dz: number): boolean {
    const { room, others, kind, pose } = this;
    const at = settle(room, others, kind, {
      ...pose,
      x: pose.x + dx,
      z: pose.z + dz,
    });
    // Pushed out to somewhere else altogether is not a nudge.
    if (
      !at ||
      Math.hypot(at.x - pose.x - dx, at.z - pose.z - dz) >
        Math.hypot(dx, dz) * 1.5 + 0.002
    )
      return false;
    const isMoved = Math.hypot(at.x - pose.x, at.z - pose.z) > 1e-5;
    this.pose = at;
    return isMoved;
  }

  private raw: number | null = null;
  /** The dial has been taken hold of, or let go. */
  grip(isOn: boolean): void {
    this.raw = isOn ? this.pose.turn : null;
  }

  turnBy(by: number): void {
    const { room, others, kind, pose } = this;
    this.isTurned = true;
    const raw = wrap((this.raw ?? pose.turn) + by);
    if (this.raw !== null) this.raw = raw;
    const turn = this.raw === null ? raw : square(raw);
    const at = settle(room, others, kind, { ...pose, turn });
    // A corner in the way pushes it over a little, and no more than that.
    if (at && Math.hypot(at.x - pose.x, at.z - pose.z) < 0.12) this.pose = at;
  }

  get ground() {
    return surfaceOf(this.room, this.pose.on).ground;
  }
}
