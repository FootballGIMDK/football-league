import { Link, useParams } from "react-router-dom";

import { leagueApi } from "../api/endpoints";
import { Crest } from "../components/Crest";
import { FormPills } from "../components/FormPills";
import { MatchRow } from "../components/MatchRow";
import { Empty, ErrorBox, Loading } from "../components/States";
import { useApi } from "../hooks/useApi";
import { POSITION_LABEL, formGuide, playerName, resultFor } from "../lib/football";
import { useAuth } from "../store/auth";

export function TeamPage() {
  const { slug = "" } = useParams();
  const loggedIn = useAuth((s) => Boolean(s.access));
  const { data, error, loading, reload } = useApi(
    () =>
      Promise.all([leagueApi.team(slug), leagueApi.players(slug), leagueApi.matches({ team: slug })]),
    [slug],
  );
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;

  const [team, players, matches] = data;
  const results = matches.map((m) => resultFor(m, team.id)).filter(Boolean);
  const count = (r: string) => results.filter((x) => x === r).length;

  return (
    <div className="grid gap-10">
      <header className="flex flex-wrap items-center gap-6">
        <Crest team={team} size="lg" />
        <div className="grid gap-2">
          <h1 className="text-3xl font-bold sm:text-4xl">{team.name}</h1>
          <p className="text-muted">
            Капітан {playerName(team.captain)}. Перемог {count("W")}, нічиїх {count("D")},
            поразок {count("L")}.
          </p>
          <div className="flex items-center gap-2 text-sm">
            Форма <FormPills results={formGuide(matches, team.id)} />
          </div>
        </div>
        <Link
          to={loggedIn ? `/me/join?team=${team.slug}` : "/login"}
          className="btn ml-auto"
        >
          Подати заявку в команду
        </Link>
      </header>

      <div className="grid gap-10 lg:grid-cols-[20rem_1fr]">
        <section className="grid content-start gap-3" aria-labelledby="squad">
          <h2 id="squad" className="text-lg font-bold">
            Склад
          </h2>
          {players.length ? (
            <ul className="panel divide-y divide-line">
              {players.map((m) => (
                <li key={m.id} className="flex items-center gap-4 px-4 py-3">
                  <span className="w-8 text-right font-display text-xl font-black text-turf">
                    {m.number ?? "–"}
                  </span>
                  <span className="grid">
                    <span>{playerName(m.player)}</span>
                    {m.player.position && (
                      <span className="text-sm text-muted">{POSITION_LABEL[m.player.position]}</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Капітан ще не прийняв жодної заявки.</Empty>
          )}
        </section>

        <section className="grid content-start gap-3" aria-labelledby="matches">
          <h2 id="matches" className="text-lg font-bold">
            Матчі
          </h2>
          {matches.length ? (
            <ul className="panel p-1.5">
              {matches.map((match) => (
                <MatchRow key={match.id} match={match} highlightTeam={team.id} />
              ))}
            </ul>
          ) : (
            <Empty>Матчів ще немає.</Empty>
          )}
        </section>
      </div>
    </div>
  );
}
