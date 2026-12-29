"use client";

import type { RefObject } from "react";
import { beachFinds, bucketOf, RARE } from "@/lib/shipwreck/toys/beach";
import FindShelf from "../ui/FindShelf";
import type { ToyPicture } from "./BeachScene";

interface BucketProps {
  found: readonly string[];
  pictureRef: RefObject<ToyPicture | null>;
  onClose: () => void;
}

/** The beach's bucket. The rare one has no empty place waiting for it. */
export default function Bucket({ found, pictureRef, onClose }: BucketProps) {
  const mine = bucketOf(found);
  const total = beachFinds().length;
  const common = mine.filter((f) => f.id !== RARE.id).length;
  return (
    <FindShelf
      title="My bucket"
      countLine={`${common} of ${total} toys found${
        mine.length > common ? ", and the rare one!" : ""
      }`}
      closeLabel="Back to the beach"
      mine={mine}
      missing={total - common}
      rareId={RARE.id}
      testId="shipwreck-beach-shelf"
      pictureRef={pictureRef}
      onClose={onClose}
    />
  );
}
