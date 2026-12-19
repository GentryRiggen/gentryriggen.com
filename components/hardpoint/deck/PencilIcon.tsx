interface PencilIconProps {
  className?: string;
}

/** A small pencil: this can be typed over (a deck's name). Decorative. */
export default function PencilIcon({ className = "size-4" }: PencilIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path
        d="M10.6 2.6 13.4 5.4 5.6 13.2 2.2 13.8 2.8 10.4zM9.2 4l2.8 2.8"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
    </svg>
  );
}
