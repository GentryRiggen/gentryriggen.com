import { canConnect } from "@/lib/tattletale/net/link";

let is: boolean | null = null;

/** Whether this device can do it at all: the wire, and a room to draw. */
export function isAble(): boolean {
  if (is !== null) return is;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    is = gl !== null && canConnect();
    // There are only a few to be had, and the room wants one.
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    is = false;
  }
  return is;
}
