import { useTranslation } from "react-i18next";
import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { errorMessage } from "../api/client";
import { authApi } from "../api/endpoints";
import type { MyMembership, Profile } from "../api/types";
import { Crest } from "../components/Crest";
import { CaptainPanel, LeagueAdminPanel } from "../components/RolePanels";
import { Empty, ErrorBox, Loading } from "../components/States";
import { useApi } from "../hooks/useApi";
import { POSITIONS } from "../lib/football";
import { PageTitle } from "../components/PageTitle";
import { useAuth } from "../store/auth";

const STATUS_STYLE: Record<MyMembership["status"], string> = {
  pending: "bg-paint text-asphalt",
  active: "bg-asphalt text-chalk",
  rejected: "bg-card-red/15 text-card-red",
};

function ProfileForm({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const setUser = useAuth((s) => s.setUser);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const updated = await authApi.updateMe({
        ...form,
        preferred_number: form.preferred_number ? Number(form.preferred_number) : null,
      } as Partial<Profile>);
      setUser(updated);
      setMessage(t("cabinet.saved"));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel grid gap-4 p-6 sm:grid-cols-2">
      <label className="field">
        {t("auth.firstName")}
        <input name="first_name" defaultValue={profile.first_name} />
      </label>
      <label className="field">
        {t("auth.lastName")}
        <input name="last_name" defaultValue={profile.last_name} />
      </label>
      <label className="field">
        {t("auth.email")}
        <input name="email" type="email" defaultValue={profile.email} required />
      </label>
      <label className="field">
        {t("cabinet.phone")}
        <input name="phone" type="tel" defaultValue={profile.phone} />
      </label>
      <label className="field">
        {t("cabinet.position")}
        <select name="position" defaultValue={profile.position}>
          <option value="">{t("position.none")}</option>
          {POSITIONS.map((code) => (
            <option key={code} value={code}>
              {t(`position.${code}`)}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        {t("cabinet.number")}
        <input
          name="preferred_number"
          type="number"
          min={1}
          max={99}
          defaultValue={profile.preferred_number ?? ""}
        />
      </label>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button className="btn" disabled={busy}>
          {busy ? t("cabinet.saving") : t("cabinet.save")}
        </button>
        {message && <span role="status" className="text-bib-deep">{message}</span>}
      </div>
      {error && (
        <div className="sm:col-span-2">
          <ErrorBox message={error} />
        </div>
      )}
    </form>
  );
}

type Tab = "profile" | "team" | "league";

/** Tabs follow the user's roles; the chosen tab lives in the URL (?tab=team) so it survives a reload. */
function CabinetTabs({ tabs, active }: { tabs: Tab[]; active: Tab }) {
  const { t } = useTranslation();
  const [, setParams] = useSearchParams();
  return (
    <div role="tablist" aria-label={t("roles.tabs")} className="-mx-1 flex gap-1 overflow-x-auto px-1">
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          role="tab"
          id={`tab-${tab}`}
          aria-selected={tab === active}
          aria-controls={`panel-${tab}`}
          onClick={() => setParams(tab === "profile" ? {} : { tab })}
          className={`shrink-0 border-b-4 px-3 pb-2 font-medium ${
            tab === active ? "border-bib text-ink" : "border-transparent text-muted hover:text-ink"
          }`}
        >
          {t(`roles.tab.${tab}`)}
        </button>
      ))}
    </div>
  );
}

export function CabinetPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const { data, error, loading, reload } = useApi(
    () => Promise.all([authApi.me(), authApi.myMemberships()]),
    [],
  );
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;
  const [profile, memberships] = data;

  const tabs: Tab[] = ["profile"];
  if (profile.captain_of.length) tabs.push("team");
  if (profile.is_league_admin) tabs.push("league");
  const wanted = params.get("tab") as Tab | null;
  const active: Tab = wanted && tabs.includes(wanted) ? wanted : "profile";

  return (
    <div className="grid gap-8">
      <PageTitle aside={t("cabinet.login", { username: profile.username })}>
        {profile.first_name ? t("cabinet.hello", { name: profile.first_name }) : t("cabinet.title")}
      </PageTitle>

      {tabs.length > 1 && <CabinetTabs tabs={tabs} active={active} />}

      <div
        role={tabs.length > 1 ? "tabpanel" : undefined}
        id={`panel-${active}`}
        aria-labelledby={tabs.length > 1 ? `tab-${active}` : undefined}
      >
        {active === "team" && <CaptainPanel teams={profile.captain_of} />}
        {active === "league" && <LeagueAdminPanel />}
        {active === "profile" && (
          <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
            <section className="grid content-start gap-3" aria-labelledby="profile">
              <h2 id="profile" className="text-xl">
                {t("cabinet.profile")}
              </h2>
              <ProfileForm profile={profile} />
            </section>

            <section className="grid content-start gap-3" aria-labelledby="my-teams">
              <div className="flex items-center justify-between">
                <h2 id="my-teams" className="text-xl">
                  {t("cabinet.myTeams")}
                </h2>
                <Link to="/me/join" className="text-sm font-medium text-bib-deep hover:underline">
                  {t("cabinet.apply")}
                </Link>
              </div>
              {memberships.length ? (
                <ul className="grid gap-2">
                  {memberships.map((m) => (
                    <li key={m.id} className="panel flex items-center gap-3 p-3">
                      <Crest team={m.team_detail} size="sm" />
                      <Link to={`/teams/${m.team_detail.slug}`} className="flex-1 font-medium hover:text-bib-deep">
                        {m.team_detail.name}
                        {m.number && <span className="ml-2 text-muted">№{m.number}</span>}
                      </Link>
                      <span className={`rounded-[3px] px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[m.status]}`}>
                        {t(`cabinet.status.${m.status}`)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>
                  {t("cabinet.noTeamsBefore")}{" "}
                  <Link to="/me/join" className="font-medium text-bib-deep hover:underline">
                    {t("cabinet.noTeamsLink")}
                  </Link>{" "}
                  {t("cabinet.noTeamsAfter")}
                </Empty>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
