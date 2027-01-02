/** The museum's own drawings, by the same pen as ui/signs.tsx. */

interface SignProps {
  isOn?: boolean;
  className?: string;
}

const line = {
  stroke: "currentColor",
  strokeWidth: 2.1,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

/** One of his: three toes. */
export function PawSign({ isOn, className }: SignProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill={isOn ? "currentColor" : "none"}
      {...line}
      className={className}
    >
      <path d="M16 29c-2.400 0-4-1.800-4-4.200 0-2.300-3-5-5.200-8.300C5.200 14 7 11.700 9 12.800c1.700 1 2.800 3.200 4 4.700.3-3.300.2-8 1.200-11.500.5-2 3.100-2 3.600 0 1 3.500.9 8.200 1.200 11.500 1.200-1.500 2.300-3.700 4-4.700 2-1.100 3.800 1.200 2.200 3.700C23 19.800 20 22.500 20 24.800c0 2.400-1.600 4.200-4 4.200Z" />
    </svg>
  );
}

export function BoneSign({ isOn, className }: SignProps) {
  return (
    <svg
      viewBox="0 0 48 32"
      fill={isOn ? "currentColor" : "none"}
      {...line}
      className={className}
    >
      <path d="M14 12.500h20c-1-4 1.500-7 4.500-6.500 3 .5 4 4 2.300 6 3.200.6 4.200 7.400 0 8 1.700 2 .7 5.500-2.300 6-3 .5-5.500-2.500-4.500-6.500H14c1 4-1.500 7-4.500 6.500-3-.5-4-4-2.300-6-3.200-.6-4.200-7.400 0-8-1.700-2-.7-5.500 2.300-6 3-.5 5.500 2.500 4.500 6.500Z" />
    </svg>
  );
}
