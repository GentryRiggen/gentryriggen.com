"use client";

/* eslint-disable @next/next/no-img-element -- pictures are data URLs made on the device */
import Link from "next/link";
import { useEffect, useState } from "react";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import type { PlaneDesign } from "@/lib/wingworks/build/design";
import { MAX_NAME_LENGTH } from "@/lib/wingworks/save";
import { WINGWORKS_VERSION } from "@/lib/wingworks/version";
import Icon, { type IconName } from "../look/icons";
import { makePlaneThumbs, planeThumb } from "../look/partThumbs";
import useThumbs from "../look/useThumbs";

interface MyPlanesProps {
  planes: PlaneDesign[];
  current: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onCopy: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

function CardButton({
  icon,
  label,
  onClick,
}: {
  icon: IconName;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-full text-slate-500 transition hover:bg-slate-900/5 hover:text-slate-700 active:scale-95"
    >
      <Icon name={icon} className="size-5" />
    </button>
  );
}

function PlaneCard({
  plane,
  isCurrent,
  onSelect,
  onCopy,
  onRename,
  onDelete,
}: {
  plane: PlaneDesign;
  isCurrent: boolean;
  onSelect: () => void;
  onCopy: () => void;
  onRename: (name: string) => void;
  onDelete: () => void;
}) {
  const [mode, setMode] = useState<"view" | "rename" | "delete">("view");
  const [text, setText] = useState(plane.name);
  const src = planeThumb(plane);
  const finishRename = () => {
    if (text.trim()) onRename(text);
    setMode("view");
  };
  return (
    <li
      data-testid="plane-card"
      className={`flex flex-col overflow-hidden rounded-2xl bg-white/80 shadow-[0_2px_12px_rgba(20,40,70,0.08)] ${
        isCurrent ? "ring-2 ring-[#2f7fd8]" : "ring-1 ring-white"
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-label={`Build ${plane.name}`}
        className="relative aspect-[4/3] bg-gradient-to-b from-[#dcebf7] to-[#f6f8fa] transition active:scale-[0.98]"
      >
        {src ? (
          <img
            src={src}
            alt=""
            draggable={false}
            className="absolute inset-0 size-full object-contain p-2"
          />
        ) : (
          <span className="absolute inset-0 m-auto size-12 animate-pulse rounded-full bg-white/70" />
        )}
        {isCurrent && (
          <span className="absolute top-2 left-2 rounded-full bg-[#2f7fd8] px-2 py-0.5 text-[11px] font-semibold text-white">
            Building
          </span>
        )}
      </button>
      {mode === "delete" ? (
        <div className="flex flex-col gap-2 p-2.5">
          <span className="text-sm font-semibold text-slate-700">
            Delete this plane?
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onDelete}
              className="h-11 flex-1 rounded-full bg-[#ff7a3d] text-sm font-semibold text-white active:scale-95"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={() => setMode("view")}
              className="h-11 flex-1 rounded-full bg-slate-900/5 text-sm font-semibold text-slate-700 active:scale-95"
            >
              Keep
            </button>
          </div>
        </div>
      ) : mode === "rename" ? (
        <form
          className="flex items-center gap-1.5 p-2"
          onSubmit={(e) => {
            e.preventDefault();
            finishRename();
          }}
        >
          <input
            aria-label="Plane name"
            autoFocus
            value={text}
            maxLength={MAX_NAME_LENGTH}
            onChange={(e) => setText(e.target.value)}
            onBlur={finishRename}
            className="h-11 min-w-0 flex-1 rounded-xl bg-white px-3 text-[15px] font-semibold text-slate-800 ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-[#2f7fd8]"
          />
          <button
            type="submit"
            aria-label="Save name"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-[#2f7fd8] text-white active:scale-95"
          >
            <Icon name="check" className="size-5" weight={2.2} />
          </button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-0.5 py-1 pr-1 pl-3">
          <span className="min-w-[6rem] flex-1 truncate text-[15px] font-semibold text-slate-800">
            {plane.name}
          </span>
          <CardButton
            icon="pencil"
            label="Rename"
            onClick={() => {
              setText(plane.name);
              setMode("rename");
            }}
          />
          <CardButton icon="copy" label="Copy" onClick={onCopy} />
          <CardButton
            icon="bin"
            label="Delete"
            onClick={() => setMode("delete")}
          />
        </div>
      )}
    </li>
  );
}

/**
 * The My Planes shelf: every saved plane as a picture made on the device,
 * with New, Copy, Rename and Delete (which asks first).
 */
export default function MyPlanes({
  planes,
  current,
  onSelect,
  onNew,
  onCopy,
  onRename,
  onDelete,
  onClose,
}: MyPlanesProps) {
  useThumbs();
  useEffect(() => {
    // After the sheet has drawn, so it opens at once.
    const id = window.setTimeout(() => makePlaneThumbs(planes), 30);
    return () => window.clearTimeout(id);
  }, [planes]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="My planes"
      data-testid="my-planes"
      className={`fixed inset-0 z-50 flex items-end justify-center bg-[#1b2a3a]/25 backdrop-blur-[3px] sm:items-center ${SAFE_INSETS}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="m-3 flex max-h-[min(88%,760px)] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] bg-[#f3f6f9]/90 shadow-[0_24px_60px_rgba(20,40,70,0.28)] ring-1 ring-white/80 backdrop-blur-2xl">
        <div className="flex items-center gap-3 px-5 pt-4 pb-3">
          <span className="grid size-10 place-items-center rounded-full bg-[#2f7fd8]/10 text-[#2f7fd8]">
            <Icon name="planes" className="size-5" />
          </span>
          <h2 className="flex-1 text-lg font-semibold tracking-tight text-slate-800">
            My planes
          </h2>
          <button
            type="button"
            onClick={onNew}
            className="flex h-11 items-center gap-1.5 rounded-full bg-[#2f7fd8] pr-4 pl-3 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(47,127,216,0.3)] active:scale-95"
          >
            <Icon name="plus" className="size-5" weight={2.2} />
            New
          </button>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="grid size-11 place-items-center rounded-full bg-slate-900/5 text-slate-600 active:scale-95"
          >
            <Icon name="close" className="size-5" />
          </button>
        </div>
        <ul className="grid grid-cols-2 gap-3 overflow-y-auto px-5 pt-1 pb-5 sm:grid-cols-3">
          {planes.map((p) => (
            <PlaneCard
              key={p.id}
              plane={p}
              isCurrent={p.id === current}
              onSelect={() => onSelect(p.id)}
              onCopy={() => onCopy(p.id)}
              onRename={(name) => onRename(p.id, name)}
              onDelete={() => onDelete(p.id)}
            />
          ))}
        </ul>
        <div className="flex justify-center border-t border-slate-900/5 px-5 py-1.5">
          <Link
            href="/wingworks/versions"
            data-testid="version-link"
            className="flex min-h-11 items-center rounded-full px-3 text-[13px] font-medium text-slate-500 transition hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none"
          >
            What&apos;s new · v{WINGWORKS_VERSION}
          </Link>
        </div>
      </div>
    </div>
  );
}
