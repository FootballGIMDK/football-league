import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";

import { leagueApi } from "../api/endpoints";
import { Scoreboard } from "../components/Scoreboard";
import { Empty, ErrorBox, Loading } from "../components/States";
import { useApi } from "../hooks/useApi";
import { playerName } from "../lib/football";
import { NotFoundPage } from "./NotFoundPage";

export function MatchPage() {
  const { t } = useTranslation();
  const id = Number(useParams().id);
  const { data: match, error, notFound, loading, reload } = useApi(() => leagueApi.match(id), [id]);
  if (loading) return <Loading />;
  if (notFound) return <NotFoundPage />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!match) return null;

  const goals = [...match.goals].sort((a, b) => a.minute - b.minute);
  let home = 0;
  let away = 0;

  return (
    <div className="grid gap-8">
      <Scoreboard match={match} />
      <section className="grid gap-3" aria-labelledby="goals">
        <h2 id="goals" className="text-lg font-bold">
          {t("match.goals")}
        </h2>
        {match.status !== "finished" ? (
          <Empty>{t("match.notPlayed")}</Empty>
        ) : goals.length ? (
          <ol className="panel divide-y divide-line">
            {goals.map((goal) => {
              const isHome = goal.team === match.home_team;
              if (isHome) home += 1;
              else away += 1;
              return (
                <li
                  key={goal.id}
                  className={`flex items-center gap-4 px-4 py-3 ${isHome ? "" : "flex-row-reverse text-right"}`}
                >
                  <span className="w-12 font-display font-bold text-bib-deep">{goal.minute}'</span>
                  <span className="flex-1">{playerName(goal.scorer)}</span>
                  <span className="tabular rounded-[3px] bg-bib-soft px-2 py-0.5 text-sm font-semibold">
                    {home}:{away}
                  </span>
                </li>
              );
            })}
          </ol>
        ) : (
          <Empty>{t("match.goalless")}</Empty>
        )}
      </section>
    </div>
  );
}
