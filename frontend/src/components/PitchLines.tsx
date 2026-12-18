/** Chalk markings of half a pitch, drawn behind the scoreboard on the turf panel. */
export function PitchLines() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 800 320"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <rect x="16" y="16" width="768" height="288" rx="6" />
      <line x1="400" y1="16" x2="400" y2="304" />
      <circle cx="400" cy="160" r="62" />
      <circle cx="400" cy="160" r="3" fill="currentColor" />
      <rect x="16" y="88" width="96" height="144" />
      <rect x="688" y="88" width="96" height="144" />
      <path d="M112 128a40 40 0 0 1 0 64M688 128a40 40 0 0 0 0 64" />
    </svg>
  );
}
