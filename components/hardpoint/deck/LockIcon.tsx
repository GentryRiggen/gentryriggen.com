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
        d="M5 7V5a3 3 0 0 1 6 0v2"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <rect x={3} y={7} width={10} height={7.5} rx={1.6} fill="currentColor" />
      <rect x={7.2} y={9.4} width={1.6} height={2.8} rx={0.8} fill="#0b0f14" />
    </svg>
  );
}
