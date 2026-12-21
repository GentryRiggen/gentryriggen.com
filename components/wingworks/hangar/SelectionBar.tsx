"use client";

/* eslint-disable @next/next/no-img-element -- pictures are data URLs made on the device */
import type { PartId } from "@/lib/wingworks/parts/types";
import Icon, { type IconName } from "../look/icons";
import { PART_LABEL } from "../look/labels";
import { GLASS } from "../look/palette";
import { partThumb } from "../look/partThumbs";
import useThumbs from "../look/useThumbs";

interface SelectionBarProps {
  part: PartId;
  canRotate: boolean;
  canRemove: boolean;
  onRotate: () => void;
  onRemove: () => void;
  onClose: () => void;
}

function Action({
  icon,
  label,
  onClick,
  disabled = false,
  tone = "plain",
}: {
  icon: IconName;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  tone?: "plain" | "warm";
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-12 items-center gap-2 rounded-full px-3 sm:px-4 text-sm font-semibold transition active:scale-95 disabled:opacity-35 disabled:active:scale-100 ${
        tone === "warm"
          ? "bg-[#ff7a3d]/12 text-[#d65a20] hover:bg-[#ff7a3d]/20"
          : "bg-slate-900/[0.05] text-slate-700 hover:bg-slate-900/10"
      }`}
    >
      <Icon name={icon} className="size-5" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

/**
 * The selected part: its picture, Rotate and Remove (with its twin).
 * Rotate is always there, greyed for a part with only one way round, so
 * the bar keeps its shape from part to part.
 */
export default function SelectionBar({
  part,
  canRotate,
  canRemove,
  onRotate,
  onRemove,
  onClose,
}: SelectionBarProps) {
  useThumbs();
  const src = partThumb(part);
  return (
    <div
      data-testid="selection-bar"
      className={`${GLASS} pointer-events-auto flex max-w-full items-center gap-2 rounded-full py-1.5 pr-1.5 pl-2`}
    >
      <span className="grid size-11 place-items-center rounded-full bg-white/80">
        {src && (
          <img
            src={src}
            alt=""
            className="size-9 object-contain"
            draggable={false}
          />
        )}
      </span>
      <span className="pr-1 text-sm font-semibold text-slate-700">
        {PART_LABEL[part]}
      </span>
      <Action
        icon="rotate"
        label="Rotate"
        onClick={onRotate}
        disabled={!canRotate}
      />
      {canRemove && (
        <Action icon="bin" label="Remove" onClick={onRemove} tone="warm" />
      )}
      <button
        type="button"
        aria-label="Done"
        onClick={onClose}
        className="grid size-12 place-items-center rounded-full text-slate-500 transition hover:bg-slate-900/5 active:scale-95"
      >
        <Icon name="close" className="size-5" />
      </button>
    </div>
  );
}
