"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import { photoAlbum, type AlbumPhoto } from "@/lib/shipwreck/photo/album";
import { photoFileName } from "@/lib/shipwreck/photo/layout";
import {
  shareOrSavePhoto,
  shareSheetLikely,
} from "@/lib/shipwreck/photo/share";
import Icon from "@/components/shipwreck/ui/Icon";
import { sharedWords } from "./PhotoCard";
import { useReturnFocus } from "./useReturnFocus";
import {
  FOCUS,
  PANEL,
  PRIMARY,
  ROUND,
  SECONDARY,
} from "@/components/shipwreck/ui/styles";

interface AlbumProps {
  onClose: () => void;
  /** The album changed (a photo deleted): the title's count refreshes. */
  onChanged?: () => void;
}

interface Shown {
  photo: AlbumPhoto;
  blob: Blob;
  url: string;
}

/**
 * The photo album (1.59), from the title: the last photos taken on this
 * device, newest first. Tap one to see it big, share or save it again, or
 * delete it (a second tap says yes).
 */
export default function Album({ onClose, onChanged }: AlbumProps) {
  // null while loading; "failed": the album could not be opened (private
  // mode, a full disk), never shown as an empty one.
  const [photos, setPhotos] = useState<Shown[] | "failed" | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const [canShare] = useState(() => shareSheetLikely());
  const closeRef = useRef<HTMLButtonElement>(null);
  const urls = useRef<string[]>([]);
  useReturnFocus('[data-testid="shipwreck-photos-open"]');

  useEffect(() => {
    let live = true;
    photoAlbum()
      .list()
      .then((list) => {
        if (!live) return;
        const shown = list.map((photo) => {
          const blob = new Blob([photo.bytes], { type: photo.type });
          const url = URL.createObjectURL(blob);
          urls.current.push(url);
          return { photo, blob, url };
        });
        setPhotos(shown);
      })
      .catch(() => {
        if (live) setPhotos("failed");
      });
    const made = urls.current;
    return () => {
      live = false;
      for (const u of made) URL.revokeObjectURL(u);
    };
  }, []);

  const current = useMemo(
    () =>
      (Array.isArray(photos) ? photos : []).find((p) => p.photo.id === open) ??
      null,
    [photos, open]
  );

  const back = () => {
    setConfirm(false);
    setSaid(null);
    if (current) setOpen(null);
    else onClose();
  };
  const backRef = useRef(back);
  useEffect(() => {
    backRef.current = back;
  });
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") backRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const remove = async (shown: Shown) => {
    if (!confirm) {
      setConfirm(true);
      return;
    }
    setConfirm(false);
    try {
      await photoAlbum().remove(shown.photo.id);
    } catch {
      // Kept on screen (and on the device): say so, and let them try again.
      setSaid("Could not delete it. Try again!");
      return;
    }
    URL.revokeObjectURL(shown.url);
    setPhotos((list) =>
      Array.isArray(list)
        ? list.filter((p) => p.photo.id !== shown.photo.id)
        : list
    );
    setOpen(null);
    onChanged?.();
  };

  const share = async (shown: Shown) => {
    const result = await shareOrSavePhoto(
      shown.blob,
      photoFileName(shown.photo.ship, shown.photo.takenAt)
    );
    setSaid(sharedWords(result));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="My photos"
      data-testid="shipwreck-album"
      className={`fixed inset-0 z-50 flex flex-col bg-slate-950/95 text-slate-100 dark:bg-slate-950/95 ${SAFE_INSETS}`}
    >
      <div className="flex shrink-0 items-center gap-3 p-3">
        <button
          ref={closeRef}
          type="button"
          aria-label={current ? "Back to my photos" : "Back to the title"}
          data-testid="shipwreck-album-back"
          onClick={back}
          className={ROUND}
        >
          <Icon name="back" className="size-8" />
        </button>
        <h2 className="text-2xl font-semibold sm:text-3xl">My photos</h2>
      </div>

      {current ? (
        <div className="flex min-h-0 flex-1 flex-col items-center gap-4 px-3 pb-3">
          <div className="flex min-h-0 w-full flex-1 items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- a blob: URL made on the device */}
            <img
              src={current.url}
              alt={`Photo of the ${current.photo.name}`}
              data-testid="shipwreck-album-photo"
              className="max-h-full max-w-full select-auto rounded-md [-webkit-touch-callout:default] object-contain shadow-2xl shadow-black/70"
            />
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              data-testid="shipwreck-album-share"
              onClick={() => share(current)}
              className={PRIMARY}
            >
              <Icon name={canShare ? "share" : "down"} className="size-7" />
              {canShare ? "Share or save" : "Save"}
            </button>
            <button
              type="button"
              data-testid="shipwreck-album-delete"
              onClick={() => remove(current)}
              className={
                confirm
                  ? `${SECONDARY} border-rose-300 bg-rose-600 text-white hover:bg-rose-500 dark:bg-rose-600`
                  : SECONDARY
              }
            >
              <Icon name="trash" className="size-7" />
              {confirm ? "Yes, delete it" : "Delete"}
            </button>
            <span
              role="status"
              className="min-w-[4rem] text-lg font-semibold text-emerald-300"
            >
              {said}
            </span>
          </div>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3">
          {photos === null ? null : photos === "failed" ? (
            <p
              role="alert"
              data-testid="shipwreck-album-failed"
              className={`${PANEL} mx-auto mt-8 max-w-md p-5 text-center text-lg`}
            >
              We couldn&apos;t open your photos. Try again later!
            </p>
          ) : photos.length === 0 ? (
            <p
              data-testid="shipwreck-album-empty"
              className={`${PANEL} mx-auto mt-8 max-w-md p-5 text-center text-lg`}
            >
              No photos yet. Tap the camera while a ship&apos;s story plays to
              snap one.
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {photos.map((p) => (
                <li key={p.photo.id}>
                  <button
                    type="button"
                    aria-label={`Open the photo of the ${p.photo.name}`}
                    data-testid="shipwreck-album-item"
                    onClick={() => {
                      setConfirm(false);
                      setSaid(null);
                      setOpen(p.photo.id);
                    }}
                    className={`block w-full touch-manipulation overflow-hidden rounded-md shadow-lg shadow-black/50 active:scale-95 ${FOCUS}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- a blob: URL made on the device */}
                    <img
                      src={p.url}
                      alt=""
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
