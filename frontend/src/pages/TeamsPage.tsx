import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { leagueApi } from "../api/endpoints";
import { Crest } from "../components/Crest";
import { Empty, ErrorBox, Loading } from "../components/States";
import { useApi } from "../hooks/useApi";
import { playerName } from "../lib/football";

export function TeamsPage() {
  const { t } = useTranslation();
  const { data, error, loading, reload } = useApi(() => leagueApi.teams(), []);
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data?.length) return <Empty>{t("teams.empty")}</Empty>;

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-bold sm:text-3xl">{t("teams.title")}</h1>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {data.map((team) => (
          <li key={team.id}>
            <Link
              to={`/teams/${team.slug}`}
              className="panel flex h-full items-center gap-4 p-4 hover:border-turf"
            >
              <Crest team={team} />
              <span className="grid">
                <span className="font-display font-medium">{team.name}</span>
                <span className="text-sm text-muted">{t("common.captain", { name: playerName(team.captain) })}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
