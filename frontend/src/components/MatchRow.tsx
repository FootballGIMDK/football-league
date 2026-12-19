import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import type { Match } from "../api/types";
import { formatDay, formatTime } from "../lib/football";
import { Crest } from "./Crest";

export function MatchRow({ match, highlightTeam }: { match: Match; highlightTeam?: number }) {
  const { t } = useTranslation();
  const finished = match.status === "finished";
  const side = (id: number) => (id === highlightTeam ? "font-semibold" : "");
  return (
    <li>
      <Link
        to={`/matches/${match.id}`}
        className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-line/70 px-3 py-3 hover:bg-paper sm:grid-cols-[9rem_1fr_auto_1fr]"
      >
        <span className="col-span-3 whitespace-nowrap text-xs text-muted sm:col-span-1 sm:text-sm">
          {formatDay(match.kickoff)}
        </span>
        <span className={`flex items-center justify-end gap-2 text-right ${side(match.home_team)}`}>
          {match.home_team_detail.name}
          <Crest team={match.home_team_detail} size="sm" />
        </span>
        <span
          className={`tabular min-w-16 px-2.5 py-1 text-center font-display text-sm font-bold ${
            finished ? "bg-asphalt text-chalk" : "text-muted shadow-[inset_0_0_0_1.5px_var(--color-line)]"
          }`}
        >
          {finished
            ? `${match.home_score}:${match.away_score}`
            : match.status === "cancelled"
              ? t("common.cancelledShort")
              : formatTime(match.kickoff)}
        </span>
        <span className={`flex items-center gap-2 ${side(match.away_team)}`}>
          <Crest team={match.away_team_detail} size="sm" />
          {match.away_team_detail.name}
        </span>
      </Link>
    </li>
  );
}
