/** Painted markings of a small court, drawn on the asphalt behind the scoreboard. */
export function PitchLines() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 800 320"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      strokeWidth="5"
    >
      <g stroke="rgb(243 244 239 / 0.16)">
        <rect x="24" y="24" width="752" height="272" />
        <line x1="400" y1="24" x2="400" y2="296" />
        <circle cx="400" cy="160" r="58" />
        <path d="M24 92 h70 a68 68 0 0 1 0 136 h-70 M776 92 h-70 a68 68 0 0 0 0 136 h70" />
      </g>
      {/* A second, yellow layer: courts are often shared with basketball or handball. */}
      <path d="M24 60 h120 a100 100 0 0 1 0 200 h-120" stroke="rgb(244 205 42 / 0.22)" />
    </svg>
  );
}
