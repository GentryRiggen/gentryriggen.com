interface LockIconProps {
  className?: string;
}

/** A small padlock (a locked deck or faction). Decorative. */
export default function LockIcon({ className = "size-3.5" }: LockIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path
        d="M5 7V5a3 3 0 0 1 6 0v2M3 7h10v7H3z"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
    </svg>
  );
}
