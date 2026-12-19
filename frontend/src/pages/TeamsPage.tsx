import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { leagueApi } from "../api/endpoints";
import { Crest } from "../components/Crest";
import { PageTitle } from "../components/PageTitle";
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
      <PageTitle aside={t("teams.count", { count: data.length })}>{t("teams.title")}</PageTitle>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {data.map((team) => (
          <li key={team.id}>
            <Link
              to={`/teams/${team.slug}`}
              className="panel grid h-full justify-items-center gap-3 px-3 pt-6 pb-4 text-center hover:shadow-[0_0_0_2px_var(--color-bib)]"
            >
              <Crest team={team} size="lg" />
              <span className="grid gap-0.5">
                <span className="font-display text-lg font-bold [font-stretch:85%]">{team.name}</span>
                <span className="text-sm text-muted">{t("common.captain", { name: playerName(team.captain) })}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
