import type { TeamShort } from "../api/types";
import { initials, kitColors } from "../lib/football";

const SIZES = { sm: "size-7", md: "size-10", lg: "size-16 sm:size-24" };

/** The team's mini shirt: body in the shirt colour, sleeves and collar in the second kit colour. */
export function Crest({ team, size = "md" }: { team: TeamShort; size?: keyof typeof SIZES }) {
  const [main, accent] = kitColors(team.slug);
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" className={`${SIZES[size]} shrink-0`}>
      <path
        d="M13 4 L4 9 L7 17 L11 15.5 V36 H29 V15.5 L33 17 L36 9 L27 4 Q20 9 13 4 Z"
        fill={main}
        stroke="#252a2f"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M4 9 L7 17 L11 15.5 V12 Z M36 9 L33 17 L29 15.5 V12 Z" fill={accent} />
      <path d="M13 4 Q20 9 27 4" fill="none" stroke={accent} strokeWidth="2.4" />
      <text
        x="20"
        y="28.5"
        textAnchor="middle"
        fontFamily="Tektur Variable, sans-serif"
        fontWeight="800"
        fontSize="10.5"
        fill="#f3f4ef"
        stroke="#252a2f"
        strokeWidth="0.6"
        paintOrder="stroke"
      >
        {initials(team.name)}
      </text>
    </svg>
  );
}
