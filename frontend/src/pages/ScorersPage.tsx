import { useTranslation } from "react-i18next";
import { leagueApi } from "../api/endpoints";
import { PageTitle } from "../components/PageTitle";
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
      <PageTitle aside={data.season.name}>{t("scorers.title")}</PageTitle>
      <ol className="panel divide-y divide-line">
        {data.scorers.map((scorer, i) => (
          <li key={scorer.id} className={`grid grid-cols-[2rem_1fr_auto] items-center gap-4 px-4 py-3.5 ${i === 0 ? "bg-bib-soft/60" : ""}`}>
            <span className="font-display text-lg font-bold">{i + 1}</span>
            <span className="grid gap-1.5">
              <span className="font-medium">
                {playerName(scorer)}
                {scorer.position && (
                  <span className="ml-2 text-sm font-normal text-muted">
                    {t(`position.${scorer.position}`)}
                  </span>
                )}
              </span>
              <span className="h-1.5 bg-line/70" aria-hidden="true">
                <span
                  className="block h-full bg-bib"
                  style={{ width: `${(scorer.goal_count / best) * 100}%` }}
                />
              </span>
            </span>
            <span className="tabular font-display text-3xl font-black">{scorer.goal_count}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
