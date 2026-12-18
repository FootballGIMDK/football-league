import type { TeamShort } from "../api/types";
import { initials, kitColors } from "../lib/football";

const SIZES = { sm: "size-7 text-[10px]", md: "size-10 text-xs", lg: "size-14 text-base sm:size-20 sm:text-xl" };

/** A round two-tone crest with the team's initials: half shirt colour, half shorts colour. */
export function Crest({ team, size = "md" }: { team: TeamShort; size?: keyof typeof SIZES }) {
  const [main, accent] = kitColors(team.slug);
  return (
    <span
      aria-hidden="true"
      className={`${SIZES[size]} inline-grid shrink-0 place-items-center rounded-full font-display font-bold ring-2 ring-white`}
      style={{
        // Shirt colour with a diagonal sash in the second kit colour.
        background: `linear-gradient(135deg, ${main} 0 60%, ${accent} 60% 74%, ${main} 74% 100%)`,
        color: "#f4f7f1",
      }}
    >
      <span style={{ textShadow: "0 1px 0 rgb(0 0 0 / 0.25)" }}>{initials(team.name)}</span>
    </span>
  );
}
