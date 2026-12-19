import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import type { Match } from "../api/types";
import { formatDay, formatTime } from "../lib/football";
import { Crest } from "./Crest";
import { PitchLines } from "./PitchLines";

/** The court panel: the one loud element of the design. The score sits on an orange bib. */
export function Scoreboard({ match, title }: { match: Match; title?: string }) {
  const { t } = useTranslation();
  const finished = match.status === "finished";
  const home = match.home_team_detail;
  const away = match.away_team_detail;
  return (
    <section
      aria-label={title ?? t("match.label")}
      className="relative overflow-hidden rounded-panel bg-asphalt text-chalk"
    >
      <div className="fence h-3 border-b-2 border-chalk/15" aria-hidden="true" />
      <PitchLines />
      <div className="relative grid gap-7 px-4 py-8 sm:px-10 sm:py-11">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-chalk/75">
          {title && (
            <span className="bg-paint px-2 py-0.5 font-display font-bold text-asphalt">{title}</span>
          )}
          <span>
            {t("common.round", { round: match.round })}, {formatDay(match.kickoff)}
            {match.venue && `, ${match.venue}`}
          </span>
        </p>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-10">
          <Link
            to={`/teams/${home.slug}`}
            className="flex flex-col items-center gap-3 text-center hover:text-paint sm:flex-row sm:justify-end sm:text-right"
          >
            <span className="order-2 font-display text-base font-bold [font-stretch:80%] sm:order-1 sm:text-2xl">
              {home.name}
            </span>
            <span className="order-1 sm:order-2">
              <Crest team={home} size="lg" />
            </span>
          </Link>
          <Link
            to={`/matches/${match.id}`}
            className="score-in tabular bg-bib px-3 py-1 font-display text-4xl font-black text-asphalt [font-stretch:100%] hover:bg-paint sm:px-7 sm:py-2 sm:text-7xl"
            aria-label={
              finished
                ? t("match.score", { score: `${match.home_score}:${match.away_score}` })
                : t("match.details")
            }
          >
            {finished ? `${match.home_score}:${match.away_score}` : formatTime(match.kickoff)}
          </Link>
          <Link
            to={`/teams/${away.slug}`}
            className="flex flex-col items-center gap-3 text-center hover:text-paint sm:flex-row sm:text-left"
          >
            <Crest team={away} size="lg" />
            <span className="font-display text-base font-bold [font-stretch:80%] sm:text-2xl">{away.name}</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
