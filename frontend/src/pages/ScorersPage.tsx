import { useTranslation } from "react-i18next";
import { leagueApi } from "../api/endpoints";
import { Empty, ErrorBox, Loading } from "../components/States";
import { useApi } from "../hooks/useApi";
import { playerName } from "../lib/football";

async function loadScorers() {
  const season = await leagueApi.activeSeason();
  if (!season) return null;
  return { season, scorers: await leagueApi.topScorers(season.id) };
}

export function ScorersPage() {
  const { t } = useTranslation();
  const { data, error, loading, reload } = useApi(loadScorers, []);
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data?.scorers.length) return <Empty>{t("scorers.empty")}</Empty>;

  const best = data.scorers[0].goal_count;
  return (
    <div className="grid max-w-3xl gap-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{t("scorers.title")}</h1>
        <p className="mt-1 text-muted">{data.season.name}</p>
      </div>
      <ol className="grid gap-2">
        {data.scorers.map((scorer, i) => (
          <li key={scorer.id} className="panel grid grid-cols-[2rem_1fr_auto] items-center gap-4 px-4 py-3">
            <span className="font-display font-bold text-muted">{i + 1}</span>
            <span className="grid gap-1.5">
              <span className="font-medium">
                {playerName(scorer)}
                {scorer.position && (
                  <span className="ml-2 text-sm font-normal text-muted">
                    {t(`position.${scorer.position}`)}
                  </span>
                )}
              </span>
              <span className="h-1.5 rounded-full bg-bib-soft" aria-hidden="true">
                <span
                  className="block h-full rounded-full bg-asphalt"
                  style={{ width: `${(scorer.goal_count / best) * 100}%` }}
                />
              </span>
            </span>
            <span className="font-display text-2xl font-black">{scorer.goal_count}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
