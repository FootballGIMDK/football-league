import { useTranslation } from "react-i18next";
import { leagueApi } from "../api/endpoints";
import type { Match } from "../api/types";
import { MatchRow } from "../components/MatchRow";
import { Empty, ErrorBox, Loading } from "../components/States";
import { useApi } from "../hooks/useApi";

async function loadFixtures() {
  const season = await leagueApi.activeSeason();
  if (!season) return null;
  const matches = await leagueApi.matches({ season: season.id });
  const rounds = new Map<number, Match[]>();
  for (const match of matches) {
    rounds.set(match.round, [...(rounds.get(match.round) ?? []), match]);
  }
  return { season, rounds: [...rounds.entries()].sort(([a], [b]) => a - b) };
}

export function FixturesPage() {
  const { t } = useTranslation();
  const { data, error, loading, reload } = useApi(loadFixtures, []);
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data || !data.rounds.length) return <Empty>{t("fixtures.empty")}</Empty>;

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{t("fixtures.title")}</h1>
        <p className="mt-1 text-muted">
          {t("fixtures.subtitle", { season: data.season.name })}
        </p>
      </div>
      {data.rounds.map(([round, matches]) => (
        <section key={round} className="grid gap-2" aria-labelledby={`round-${round}`}>
          <h2 id={`round-${round}`} className="text-base font-bold">
            {t("common.round", { round })}
          </h2>
          <ul className="panel p-1.5">
            {matches.map((match) => (
              <MatchRow key={match.id} match={match} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
