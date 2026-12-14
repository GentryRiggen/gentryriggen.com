"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { photoAlbum, newPhotoId } from "@/lib/shipwreck/photo/album";
import { photoFacts, type PhotoFacts } from "@/lib/shipwreck/photo/facts";
import { photoFileName } from "@/lib/shipwreck/photo/layout";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { SceneRuntime } from "@/components/shipwreck/scene/runtime";
import type { PhotoPort } from "./capture";
import { canvasToJpeg, drawPostcard } from "./compose";

export type Snap =
  | { status: "taking"; facts: PhotoFacts }
  | {
      status: "ready";
      facts: PhotoFacts;
      blob: Blob;
      url: string;
      fileName: string;
      /** It could not go into My photos (no room, private mode): the
       *  card says so, so it can be saved now. */
      notKept?: true;
    }
  | { status: "failed"; facts: PhotoFacts };

interface UsePhotoSnapOptions {
  store: PlaybackStore;
  runtime: SceneRuntime;
  port: PhotoPort;
  /** The shutter's sound (quiet when sound is off). */
  onShutter: () => void;
  /** A photo was kept in the album (the title's count refreshes). */
  onSaved?: () => void;
}

/**
 * "Snap a photo" (1.59): freezes the moment (pauses the night; played on
 * close if it was playing), takes the next drawn frame, draws the
 * postcard and keeps it in the album. `flash` counts up on each snap (the
 * white flash keys on it).
 */
export function usePhotoSnap({
  store,
  runtime,
  port,
  onShutter,
  onSaved,
}: UsePhotoSnapOptions) {
  const [snap, setSnap] = useState<Snap | null>(null);
  const [flash, setFlash] = useState(0);
  const resume = useRef(false);
  const busy = useRef(false);
  // Bumped by each snap and each close: a frame for an old one is dropped.
  const generation = useRef(0);
  const urlRef = useRef<string | null>(null);
  const savedRef = useRef(onSaved);
  useEffect(() => {
    savedRef.current = onSaved;
  });

  const take = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    const mine = ++generation.current;
    const s = store.getState();
    resume.current = s.playing;
    if (s.playing) s.pause();
    onShutter();
    setFlash((n) => n + 1);
    const facts = photoFacts(
      store.getState(),
      store.getState().style,
      runtime.dive?.depthM ?? null
    );
    setSnap({ status: "taking", facts });
    try {
      const frame = await port.request();
      if (mine !== generation.current) return;
      const card = drawPostcard(frame, facts);
      const blob = await canvasToJpeg(card);
      // Closed while it was being made: not kept, not shown.
      if (mine !== generation.current) return;
      const takenAt = Date.now();
      const ship = store.getState().ship;
      const fileName = photoFileName(ship, takenAt);
      const url = URL.createObjectURL(blob);
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = url;
      setSnap({ status: "ready", facts, blob, url, fileName });
      // Kept in the album (the last few). If it can't be (private mode,
      // no room), the card says so while it is still up.
      const ready: Snap = { status: "ready", facts, blob, url, fileName };
      blob
        .arrayBuffer()
        .then((bytes) =>
          photoAlbum().add({
            id: newPhotoId(takenAt),
            takenAt,
            ship,
            name: facts.name,
            bytes,
            type: blob.type || "image/jpeg",
          })
        )
        .then(
          () => savedRef.current?.(),
          () => {
            if (mine === generation.current)
              setSnap({ ...ready, notKept: true });
          }
        );
    } catch {
      if (mine === generation.current) setSnap({ status: "failed", facts });
    } finally {
      if (mine === generation.current) busy.current = false;
    }
  }, [store, runtime, port, onShutter]);

  const close = useCallback(() => {
    // Closing while the photo is being made cancels it.
    generation.current += 1;
    busy.current = false;
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setSnap(null);
    if (resume.current) store.getState().play();
    resume.current = false;
  }, [store]);

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    []
  );

  return { snap, flash, take, close };
}
