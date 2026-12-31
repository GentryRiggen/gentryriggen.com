import type { ReactNode } from "react";
import type { PartId } from "@/lib/tides-out/titanic/parts";

const FUNNEL = (
  <>
    <path d="M8.2 21l-1-13h9l1 13z" />
    <path d="M7 7l-.3-4.5h9.2L16.2 7z" />
  </>
);
const SPOKES = [0, 45, 90, 135].map((a) => (
  <rect
    key={a}
    x="11"
    y="0.8"
    width="2"
    height="22.4"
    rx="1"
    transform={`rotate(${a} 12 12)`}
  />
));
const SHAPES: Readonly<Record<PartId, ReactNode>> = {
  funnel1: FUNNEL,
  funnel2: FUNNEL,
  funnel3: FUNNEL,
  funnel4: FUNNEL,
  wheel: (
    <>
      <path
        fillRule="evenodd"
        d="M12 4a8 8 0 100 16 8 8 0 000-16zm0 2.8a5.2 5.2 0 110 10.4 5.2 5.2 0 010-10.4z"
      />
      {SPOKES}
      <circle cx="12" cy="12" r="2.6" />
    </>
  ),
  anchor: (
    <path
      fillRule="evenodd"
      d="M12 1a3 3 0 00-1.3 5.7v1.8H7v2.6h3.7v8.3C7.6 19 5.600 17 5.200 14.700L7 15.500 3.800 11 1.600 16l1.400-.6C4 20 7.600 23 12 23s8-3 9-7.600l1.400.600L20.200 11 17 15.500l1.800-.8c-.4 2.300-2.400 4.300-5.500 4.700v-8.300H17V8.500h-3.700V6.700A3 3 0 0012 1zm0 2a1 1 0 110 2 1 1 0 010-2z"
    />
  ),
  propeller: (
    <>
      {[0, 120, 240].map((a) => (
        <path
          key={a}
          d="M12 12C7.500 9 7 3.500 11 1.200c4.500 0 6.500 5.500 1 10.800z"
          transform={`rotate(${a} 12 12.500)`}
        />
      ))}
      <circle cx="12" cy="12.500" r="2.800" />
    </>
  ),
  bell: (
    <>
      <path d="M12 2.500c-4 0-5.500 3-5.500 7 0 4-1 5.500-3.500 7.500v1.500h18V17c-2.500-2-3.500-3.500-3.500-7.500 0-4-1.500-7-5.500-7z" />
      <circle cx="12" cy="20.500" r="2.200" />
    </>
  ),
  mast: (
    <path d="M11 1h2v3h5v1.800h-5V9h4l-1 5h-3v9h-2v-9H8L7 9h4V5.800H6V4h5z" />
  ),
  lifeboat: (
    <path d="M1.500 8.500c3 1.200 6.500 1.700 10.500 1.700s7.500-.5 10.500-1.700C22 14 19.500 18 17 18H7c-2.500 0-5-4-5.500-9.500z" />
  ),
  stairs: (
    <>
      <path d="M2 22v-4h4v-3.500h4V11h4V7.500h8V22z" />
      <circle cx="18" cy="3.800" r="3" />
    </>
  ),
  whistle: (
    <path d="M12 1a3 3 0 013 3v8h2V8a2.500 2.500 0 015 0v8h-5v3h3v3H4v-3h3v-3H2v-6a2.500 2.500 0 015 0v2h2V4a3 3 0 013-3z" />
  ),
};

/** One lost part, in one colour. */
export default function PartIcon({
  id,
  className = "size-8",
}: {
  id: PartId;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      {SHAPES[id]}
    </svg>
  );
}
