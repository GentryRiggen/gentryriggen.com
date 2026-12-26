/** The ranger's sewn-on patch: the game's name, a beetle and some stitches. */
export default function Patch({ className = "" }: { className?: string }) {
  const badge =
    "M200 8 C262 30 330 34 384 26 C396 118 388 214 340 290 C304 346 252 380 200 402 C148 380 96 346 60 290 C12 214 4 118 16 26 C70 34 138 30 200 8 Z";
  return (
    <svg
      viewBox="0 0 400 410"
      role="img"
      aria-label="Bug Safari"
      className={className}
    >
      <path d={badge} fill="#26331f" transform="translate(5 9)" opacity="0.5" />
      <path d={badge} fill="#2f5a3a" stroke="#f8efd6" strokeWidth="13" />
      <path d={badge} fill="none" stroke="#26331f" strokeWidth="3" />
      <g transform="translate(200 205) scale(0.915) translate(-200 -205)">
        <path
          d={badge}
          fill="none"
          stroke="#f2b632"
          strokeWidth="4.5"
          strokeDasharray="13 8"
          strokeLinecap="round"
        />
      </g>
      {/* Hills and a low sun behind the beetle. */}
      <circle cx="200" cy="272" r="62" fill="#e8642c" />
      <path
        d="M72 296 C110 262 146 270 178 292 C214 262 262 258 326 292 C296 338 250 366 200 386 C150 366 102 340 72 296 Z"
        fill="#4c7d3a"
      />
      <g stroke="#1c2616" strokeWidth="8" strokeLinecap="round" fill="none">
        <path d="M172 268 146 250 132 258M168 294H136M174 320l-24 18-4 14M228 268l26-18 14 8M232 294h32M226 320l24 18 4 14M190 240 178 220M210 240l12-20" />
      </g>
      <ellipse cx="200" cy="298" rx="36" ry="46" fill="#1c2616" />
      <path
        d="M196 262v78c-20-3-29-22-29-42 0-18 11-33 29-36ZM204 262v78c20-3 29-22 29-42 0-18-11-33-29-36Z"
        fill="#cf4257"
      />
      <circle cx="200" cy="250" r="17" fill="#1c2616" />
      <circle cx="193" cy="246" r="3.6" fill="#fff" />
      <circle cx="207" cy="246" r="3.6" fill="#fff" />
      <g
        className="bs-display"
        textAnchor="middle"
        stroke="#1c2616"
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        <text x="200" y="124" fontSize="104" strokeWidth="13" fill="#f8efd6">
          BUG
        </text>
        <text
          x="200"
          y="214"
          fontSize="98"
          strokeWidth="13"
          fill="#f2b632"
          textLength="292"
          lengthAdjust="spacingAndGlyphs"
        >
          SAFARI
        </text>
      </g>
    </svg>
  );
}
