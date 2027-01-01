interface MarkProps {
  mark: "New" | "Updated";
}

/** "New" or "Updated", on a game's picture. */
export default function Mark({ mark }: MarkProps) {
  return (
    <span className="absolute top-1.5 left-1.5 rounded-full bg-white px-2 py-0.5 text-xs leading-tight font-semibold text-[#0b0d10]">
      {mark}
    </span>
  );
}
