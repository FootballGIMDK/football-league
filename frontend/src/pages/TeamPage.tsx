import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";

import { leagueApi } from "../api/endpoints";
import { Crest } from "../components/Crest";
import { FormPills } from "../components/FormPills";
import { MatchRow } from "../components/MatchRow";
import { Empty, ErrorBox, Loading } from "../components/States";
import { useApi } from "../hooks/useApi";
import { formGuide, playerName, resultFor } from "../lib/football";
import { useAuth } from "../store/auth";
import { NotFoundPage } from "./NotFoundPage";

export function TeamPage() {
  const { t } = useTranslation();
  const { slug = "" } = useParams();
  const loggedIn = useAuth((s) => Boolean(s.access));
  const me = useAuth((s) => s.user);
  const { data, error, notFound, loading, reload } = useApi(
    () =>
      Promise.all([leagueApi.team(slug), leagueApi.players(slug), leagueApi.matches({ team: slug })]),
    [slug],
  );
  if (loading) return <Loading />;
  if (notFound) return <NotFoundPage />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;

  const [team, players, matches] = data;
  const results = matches.map((m) => resultFor(m, team.id)).filter(Boolean);
  const count = (r: string) => results.filter((x) => x === r).length;

  return (
    <div className="grid gap-10">
      <header className="fence flex flex-wrap items-center gap-6 rounded-panel bg-asphalt px-5 py-7 text-chalk sm:px-10">
        <Crest team={team} size="lg" />
        <div className="grid gap-2">
          <h1 className="text-3xl sm:text-5xl">{team.name}</h1>
          <p className="text-chalk/75">
            {t("teams.summary", {
              captain: playerName(team.captain),
              won: count("W"),
              drawn: count("D"),
              lost: count("L"),
            })}
          </p>
          <div className="flex items-center gap-2 text-sm">
            {t("teams.form")} <FormPills results={formGuide(matches, team.id)} />
          </div>
        </div>
        {!players.some((m) => m.player.id === me?.id) && (
          <Link
            to={loggedIn ? `/me/join?team=${team.slug}` : "/login"}
            // After login the player comes straight back to this team's request.
            state={loggedIn ? undefined : { from: `/me/join?team=${team.slug}` }}
            className="ml-auto rounded-box bg-bib px-5 py-2.5 font-semibold text-asphalt hover:bg-paint"
          >
            {t("teams.apply")}
          </Link>
        )}
      </header>

      <div className="grid gap-10 lg:grid-cols-[20rem_1fr]">
        <section className="grid content-start gap-3" aria-labelledby="squad">
          <h2 id="squad" className="text-xl">
            {t("teams.squad")}
          </h2>
          {players.length ? (
            <ul className="panel divide-y divide-line">
              {players.map((m) => (
                <li key={m.id} className="flex items-center gap-4 px-4 py-3">
                  <span className="grid h-9 w-8 shrink-0 place-items-center rounded-[3px] bg-bib font-display text-base font-black text-asphalt tabular">
                    {m.number ?? "–"}
                  </span>
                  <span className="grid">
                    <span>{playerName(m.player)}</span>
                    {m.player.position && (
                      <span className="text-sm text-muted">{t(`position.${m.player.position}`)}</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>{t("teams.noSquad")}</Empty>
          )}
        </section>

        <section className="grid content-start gap-3" aria-labelledby="matches">
          <h2 id="matches" className="text-xl">
            {t("teams.matches")}
          </h2>
          {matches.length ? (
            <ul className="panel p-1.5">
              {matches.map((match) => (
                <MatchRow key={match.id} match={match} highlightTeam={team.id} />
              ))}
            </ul>
          ) : (
            <Empty>{t("teams.noMatches")}</Empty>
          )}
        </section>
      </div>
    </div>
  );
}
