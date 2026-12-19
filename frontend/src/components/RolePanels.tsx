import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { errorMessage } from "../api/client";
import { leagueApi, rolesApi } from "../api/endpoints";
import type { SeasonEntry, TeamShort } from "../api/types";
import { useApi } from "../hooks/useApi";
import { useBackendUrl } from "../hooks/useBackendUrl";
import { formatDay, formatMoney } from "../lib/football";
import { ApplicationsList } from "./ApplicationsList";
import { Crest } from "./Crest";
import { Empty, ErrorBox, Loading } from "./States";

async function loadRoleData() {
  const [applications, entries, season] = await Promise.all([
    rolesApi.applications(),
    rolesApi.entries(),
    leagueApi.activeSeason(),
  ]);
  return { applications, entries, season };
}

/** Keep showing the old data while a reload after an action is in flight. */
function useRoleData() {
  const state = useApi(loadRoleData, []);
  return { ...state, firstLoad: state.loading && !state.data };
}

function PaymentBadge({ entry }: { entry: SeasonEntry }) {
  const { t } = useTranslation();
  return entry.payment_status === "paid" ? (
    <span className="rounded-[3px] bg-grass px-2 py-0.5 text-xs font-semibold text-chalk">
      {t("roles.paid")}
    </span>
  ) : (
    <span className="rounded-[3px] bg-paint px-2 py-0.5 text-xs font-semibold text-asphalt">
      {t("roles.unpaid")}
    </span>
  );
}

/** The captain's tab: requests to their team and the team's entry for the season. */
export function CaptainPanel({ teams }: { teams: TeamShort[] }) {
  const { t } = useTranslation();
  const { data, error, firstLoad, reload } = useRoleData();
  const [entering, setEntering] = useState<number | null>(null);
  const [enterError, setEnterError] = useState<string | null>(null);
  if (firstLoad) return <Loading />;
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;

  async function enter(team: TeamShort) {
    setEntering(team.id);
    setEnterError(null);
    try {
      await rolesApi.enterTeam(team.id);
      reload();
    } catch (err) {
      setEnterError(errorMessage(err));
    } finally {
      setEntering(null);
    }
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
      <section className="grid content-start gap-3" aria-labelledby="team-requests">
        <h2 id="team-requests" className="text-xl">
          {t("roles.requests")}
        </h2>
        <ApplicationsList
          applications={data.applications}
          showTeam={teams.length > 1}
          onChange={reload}
        />
      </section>

      <section className="grid content-start gap-3" aria-labelledby="team-season">
        <h2 id="team-season" className="text-xl">
          {data.season ? data.season.name : t("roles.season")}
        </h2>
        <ul className="grid gap-2">
          {teams.map((team) => {
            const entry = data.entries.find(
              (e) => e.team === team.id && e.season === data.season?.id,
            );
            return (
              <li key={team.id} className="panel grid gap-3 p-4">
                <div className="flex items-center gap-3">
                  <Crest team={team} size="md" />
                  <Link to={`/teams/${team.slug}`} className="flex-1 font-display text-lg font-bold hover:text-bib-deep">
                    {team.name}
                  </Link>
                  {entry && <PaymentBadge entry={entry} />}
                </div>
                {!data.season ? (
                  <p className="text-sm text-muted">{t("roles.noSeason")}</p>
                ) : entry ? (
                  <p className="text-sm text-muted">
                    {entry.payment_status === "paid"
                      ? t("roles.paidText", { date: formatDay(entry.paid_at ?? entry.created_at) })
                      : t("roles.unpaidText", { fee: formatMoney(entry.entry_fee) })}
                  </p>
                ) : (
                  <>
                    <p className="text-sm text-muted">
                      {t("roles.notEntered", { fee: formatMoney(data.season.entry_fee) })}
                    </p>
                    <button
                      type="button"
                      className="btn w-fit py-2"
                      disabled={entering === team.id}
                      onClick={() => void enter(team)}
                    >
                      {t("roles.enter")}
                    </button>
                  </>
                )}
              </li>
            );
          })}
        </ul>
        {enterError && <ErrorBox message={enterError} />}
      </section>
    </div>
  );
}

function EntryRow({ entry, onChange }: { entry: SeasonEntry; onChange: () => void }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await rolesApi.confirmPayment(entry.id);
      onChange();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="grid gap-2 px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <Crest team={entry.team_detail} size="sm" />
        <span className="flex-1 font-medium">{entry.team_detail.name}</span>
        <span className="tabular text-sm text-muted">{formatMoney(entry.entry_fee)}</span>
        {entry.payment_status === "paid" ? (
          <PaymentBadge entry={entry} />
        ) : (
          <button type="button" className="btn py-1.5 text-sm" disabled={busy} onClick={() => void confirm()}>
            {t("roles.confirm")}
          </button>
        )}
      </div>
      {error && <p className="whitespace-pre-line text-sm text-card-red">{error}</p>}
    </li>
  );
}

/** The league admin's tab: every request to every team, and the season's entry fees. */
export function LeagueAdminPanel() {
  const { t } = useTranslation();
  const backendUrl = useBackendUrl();
  const { data, error, firstLoad, reload } = useRoleData();
  if (firstLoad) return <Loading />;
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;

  // Unpaid entries first: they are the ones that need the admin.
  const entries = data.entries
    .filter((e) => !data.season || e.season === data.season.id)
    .sort((a, b) => Number(a.payment_status === "paid") - Number(b.payment_status === "paid"));
  const unpaid = entries.filter((e) => e.payment_status === "unpaid").length;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_24rem]">
      <section className="grid content-start gap-3" aria-labelledby="league-requests">
        <h2 id="league-requests" className="text-xl">
          {t("roles.allRequests")}
        </h2>
        <ApplicationsList applications={data.applications} showTeam onChange={reload} />
      </section>

      <section className="grid content-start gap-3" aria-labelledby="league-fees">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="league-fees" className="text-xl">
            {t("roles.fees")}
          </h2>
          <span className="text-sm text-muted">{t("roles.unpaidCount", { count: unpaid })}</span>
        </div>
        {entries.length ? (
          <ul className="panel divide-y divide-line">
            {entries.map((entry) => (
              <EntryRow key={entry.id} entry={entry} onChange={reload} />
            ))}
          </ul>
        ) : (
          <Empty>{t("roles.noEntries")}</Empty>
        )}
        <p className="text-sm text-muted">
          {t("roles.adminHint")}{" "}
          <a href={`${backendUrl}/admin/league/team/`} className="font-medium text-bib-deep hover:underline">
            {t("roles.adminLink")}
          </a>
        </p>
      </section>
    </div>
  );
}
