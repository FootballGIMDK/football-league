import { Link } from "react-router-dom";

import { leagueApi } from "../api/endpoints";
import { Scoreboard } from "../components/Scoreboard";
import { StandingsTable } from "../components/StandingsTable";
import { Empty, ErrorBox, Loading } from "../components/States";
import { useApi } from "../hooks/useApi";
import { featuredMatch, playerName } from "../lib/football";

async function loadHome() {
  const season = await leagueApi.activeSeason();
  if (!season) return null;
  const [standings, matches, scorers] = await Promise.all([
    leagueApi.standings(season.id),
    leagueApi.matches({ season: season.id }),
    leagueApi.topScorers(season.id),
  ]);
  return { season, standings, matches, scorers };
}

export function HomePage() {
  const { data, error, loading, reload } = useApi(loadHome, []);
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Empty>Сезон ще не створено. Організатор додає його в адмінці.</Empty>;

  const featured = featuredMatch(data.matches);
  const isUpcoming = featured?.status === "scheduled";

  return (
    <div className="grid gap-10">
      {featured && (
        <Scoreboard match={featured} title={isUpcoming ? "Наступний матч" : "Останній матч"} />
      )}

      <div className="grid gap-10 lg:grid-cols-[1fr_17rem]">
        <section className="grid content-start gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="text-2xl font-bold sm:text-3xl">Таблиця</h1>
            <p className="text-muted">{data.season.name}</p>
          </div>
          {data.standings.length ? (
            <StandingsTable rows={data.standings} matches={data.matches} />
          ) : (
            <Empty>У сезоні ще немає команд.</Empty>
          )}
          <p className="text-sm text-muted">
            За перемогу 3 очки, за нічию 1. При рівності очок вище команда з кращою різницею
            м'ячів, потім з більшою кількістю забитих.
          </p>
        </section>

        <aside className="grid content-start gap-4">
          <h2 className="text-lg font-bold">Бомбардири</h2>
          {data.scorers.length ? (
            <ol className="panel divide-y divide-line">
              {data.scorers.slice(0, 5).map((scorer, i) => (
                <li key={scorer.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="w-4 text-sm text-muted">{i + 1}</span>
                  <span className="flex-1">{playerName(scorer)}</span>
                  <span className="font-display font-bold">{scorer.goal_count}</span>
                </li>
              ))}
            </ol>
          ) : (
            <Empty>Ще ніхто не забив.</Empty>
          )}
          <Link to="/scorers" className="text-sm font-medium text-turf hover:underline">
            Усі бомбардири
          </Link>
        </aside>
      </div>
    </div>
  );
}
