import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import type { Match } from "../api/types";
import { formatDay, formatTime } from "../lib/football";
import { Crest } from "./Crest";
import { PitchLines } from "./PitchLines";

/** The turf panel: the one loud element of the design. */
export function Scoreboard({ match, title }: { match: Match; title?: string }) {
  const { t } = useTranslation();
  const finished = match.status === "finished";
  const home = match.home_team_detail;
  const away = match.away_team_detail;
  return (
    <section
      aria-label={title ?? t("match.label")}
      className="relative overflow-hidden rounded-panel bg-turf text-chalk"
      style={{
        backgroundImage:
          "repeating-linear-gradient(90deg, rgb(255 255 255 / 0.045) 0 64px, transparent 64px 128px)",
      }}
    >
      <div className="text-chalk/25">
        <PitchLines />
      </div>
      <div className="relative grid gap-6 px-4 py-8 sm:px-10 sm:py-10">
        <p className="text-sm text-chalk/80">
          {title && <span className="font-semibold text-card-yellow">{title}. </span>}
          {t("common.round", { round: match.round })}, {formatDay(match.kickoff)}
          {match.venue && `, ${match.venue}`}
        </p>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-8">
          <Link
            to={`/teams/${home.slug}`}
            className="flex flex-col items-center gap-3 text-center hover:text-card-yellow sm:flex-row sm:justify-end sm:text-right"
          >
            <span className="order-2 font-display text-base font-medium sm:order-1 sm:text-xl">
              {home.name}
            </span>
            <span className="order-1 sm:order-2">
              <Crest team={home} size="lg" />
            </span>
          </Link>
          <Link
            to={`/matches/${match.id}`}
            className="score-in tabular rounded-full bg-turf-deep/80 px-4 py-2.5 font-display text-3xl font-black ring-1 ring-chalk/20 hover:ring-card-yellow sm:px-8 sm:text-6xl"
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
            className="flex flex-col items-center gap-3 text-center hover:text-card-yellow sm:flex-row sm:text-left"
          >
            <Crest team={away} size="lg" />
            <span className="font-display text-sm font-medium sm:text-xl">{away.name}</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
