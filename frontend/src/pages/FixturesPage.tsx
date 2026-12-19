import { useTranslation } from "react-i18next";
import { leagueApi } from "../api/endpoints";
import type { Match } from "../api/types";
import { MatchRow } from "../components/MatchRow";
import { PageTitle } from "../components/PageTitle";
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

  // The first round that still has a match to play.
  const current = data.rounds.find(([, matches]) => matches.some((m) => m.status === "scheduled"))?.[0];

  return (
    <div className="grid gap-8">
      <div className="grid gap-4">
        <PageTitle>{t("fixtures.title")}</PageTitle>
        <p className="text-muted">{t("fixtures.subtitle", { season: data.season.name })}</p>
        {/* Jump list of rounds; the next round to be played is marked like a bib. */}
        <nav aria-label={t("fixtures.rounds")} className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {data.rounds.map(([round]) => (
            <a
              key={round}
              href={`#round-${round}`}
              aria-current={round === current ? "true" : undefined}
              className={`tabular shrink-0 rounded-box px-3 py-1.5 font-display text-sm font-bold ${
                round === current
                  ? "bg-bib text-asphalt"
                  : "bg-paper text-ink shadow-[inset_0_0_0_1.5px_var(--color-line)] hover:bg-asphalt hover:text-chalk"
              }`}
            >
              {round}
            </a>
          ))}
        </nav>
      </div>
      {data.rounds.map(([round, matches]) => (
        <section key={round} className="grid scroll-mt-4 gap-2" id={`round-${round}`} aria-labelledby={`round-${round}-title`}>
          <h2 id={`round-${round}-title`} className="flex items-center gap-2 text-lg">
            {t("common.round", { round })}
            {round === current && (
              <span className="bg-paint px-1.5 py-0.5 font-sans text-xs font-semibold text-asphalt">
                {t("fixtures.next")}
              </span>
            )}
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
