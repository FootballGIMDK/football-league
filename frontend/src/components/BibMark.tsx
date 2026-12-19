/** The brand mark: an orange training bib with a stencilled number. */
export function BibMark({ number = "1", className = "h-9 w-8" }: { number?: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 36" className={className}>
      <path
        d="M9 1 H13 Q16 6 19 1 H23 L24 9 Q27 12 28 16 V35 H4 V16 Q5 12 8 9 Z"
        fill="var(--color-bib)"
      />
      <text
        x="16"
        y="29"
        textAnchor="middle"
        fontFamily="Tektur Variable, sans-serif"
        fontWeight="900"
        fontSize="15"
        fill="var(--color-asphalt)"
      >
        {number}
      </text>
    </svg>
  );
}
