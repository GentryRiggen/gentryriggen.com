"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { TEST_HOOKS_ENABLED } from "@/lib/game-kit/testHooks";
import { setHangarRenderInfo } from "@/lib/wingworks/testHooks";

/**
 * Hands the hangar canvas's last frame (draw calls and triangles, shadow
 * pass included) to `window.__wingworks.renderInfo()` for the perf budget.
 * Dev and e2e builds only. Counts add up over a frame's passes and reset
 * just before the next one, as in the Plane Builder's probe.
 */
export default function RenderInfoProbe() {
  const get = useThree((state) => state.get);
  const last = useRef({ calls: 0, triangles: 0 });

  useEffect(() => {
    if (!TEST_HOOKS_ENABLED) return undefined;
    const { info } = get().gl;
    info.autoReset = false;
    const clear = setHangarRenderInfo(() => ({ ...last.current }));
    return () => {
      info.autoReset = true;
      clear();
    };
  }, [get]);

  useFrame(({ gl }) => {
    if (!TEST_HOOKS_ENABLED) return;
    last.current.calls = gl.info.render.calls;
    last.current.triangles = gl.info.render.triangles;
    gl.info.reset();
  });

  return null;
}
