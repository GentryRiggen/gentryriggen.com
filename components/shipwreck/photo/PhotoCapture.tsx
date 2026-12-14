"use client";

import { addAfterEffect, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import type { PhotoPort } from "./capture";

interface PhotoCaptureProps {
  port: PhotoPort;
}

/**
 * Inside the scene's Canvas: right after each frame is drawn (every pass,
 * bloom included), hands the canvas to a waiting photo request. Costs a
 * single check per frame when no photo is asked for. The night's frame
 * loop always runs, so a request is served on the next frame.
 */
export default function PhotoCapture({ port }: PhotoCaptureProps) {
  const gl = useThree((s) => s.gl);
  useEffect(
    () =>
      addAfterEffect(() => {
        if (port.pending()) port.serve(gl.domElement);
      }),
    [gl, port]
  );
  return null;
}
