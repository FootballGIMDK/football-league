import { useTranslation } from "react-i18next";
import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { errorMessage } from "../api/client";
import { authApi, leagueApi } from "../api/endpoints";
import type { MyMembership, Team } from "../api/types";
import { Crest } from "../components/Crest";
import { ErrorBox, Loading } from "../components/States";
import { useApi } from "../hooks/useApi";
import { PageTitle } from "../components/PageTitle";
import { playerName } from "../lib/football";

const STEPS = ["join.step1", "join.step2", "join.step3"];

/**
 * Joining a team in three steps (the league's version of cart → checkout → done):
 * pick a team, confirm the request with a shirt number, see the result.
 */
export function JoinTeamPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const { data, error, loading, reload } = useApi(
    () => Promise.all([leagueApi.teams(), authApi.myMemberships(), authApi.me()]),
    [],
  );
  const [selected, setSelected] = useState<Team | null>(null);
  const [number, setNumber] = useState("");
  const [done, setDone] = useState<MyMembership | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;
  const [teams, memberships, me] = data;
  const applied = new Set(memberships.map((m) => m.team));
  const preselected = teams.find((x) => x.slug === params.get("team") && !applied.has(x.id));
  const team = selected ?? preselected ?? null;
  const step = done ? 2 : team ? 1 : 0;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!team) return;
    setBusy(true);
    setSubmitError(null);
    try {
      setDone(await authApi.applyToTeam(team.id, number ? Number(number) : null));
    } catch (err) {
      setSubmitError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-3xl gap-8">
      <PageTitle>{t("join.title")}</PageTitle>

      <ol className="flex gap-1.5 sm:gap-2" aria-label={t("join.steps")}>
        {STEPS.map((label, i) => (
          <li
            key={label}
            aria-current={i === step ? "step" : undefined}
            className={`flex min-w-0 flex-1 items-center gap-1.5 rounded-box px-2 py-2 text-xs font-medium sm:gap-2 sm:px-3 sm:text-sm ${
              i === step ? "bg-ink text-chalk" : i < step ? "bg-bib-soft text-bib-deep" : "border border-line text-muted"
            }`}
          >
            <span className="font-display">{i + 1}</span>
            {t(label)}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <ul className="grid gap-2 sm:grid-cols-2">
          {teams.map((option) => {
            const already = applied.has(option.id);
            return (
              <li key={option.id}>
                <button
                  type="button"
                  disabled={already}
                  onClick={() => setSelected(option)}
                  className="panel flex w-full items-center gap-3 p-4 text-left enabled:hover:shadow-[0_0_0_2px_var(--color-bib)] disabled:opacity-50"
                >
                  <Crest team={option} />
                  <span className="grid flex-1">
                    <span className="font-medium">{option.name}</span>
                    <span className="text-sm text-muted">
                      {already ? t("join.alreadyApplied") : t("common.captain", { name: playerName(option.captain) })}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {step === 1 && team && (
        <form onSubmit={submit} className="panel grid gap-6 p-6">
          <div className="flex items-center gap-4">
            <Crest team={team} size="lg" />
            <div>
              <p className="font-display text-xl font-bold">{team.name}</p>
              <p className="text-muted">{t("join.reviewer", { name: playerName(team.captain) })}</p>
            </div>
          </div>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">{t("join.player")}</dt>
              <dd className="font-medium">{playerName(me)}</dd>
            </div>
            <div>
              <dt className="text-muted">{t("auth.email")}</dt>
              <dd className="font-medium">{me.email}</dd>
            </div>
          </dl>
          <label className="field max-w-48">
            {t("join.shirt")}
            <input
              type="number"
              min={1}
              max={99}
              step={1}
              value={number}
              placeholder={me.preferred_number ? String(me.preferred_number) : t("join.anyNumber")}
              onChange={(e) => setNumber(e.target.value)}
            />
          </label>
          {submitError && <ErrorBox message={submitError} />}
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="btn" disabled={busy}>
              {busy ? t("join.sending") : t("join.send")}
            </button>
            <button type="button" className="btn-ghost" onClick={() => setSelected(null)}>
              {t("join.other")}
            </button>
          </div>
        </form>
      )}

      {step === 2 && done && (
        <div className="grid gap-4 rounded-panel bg-asphalt p-8 text-chalk">
          <p className="font-display text-2xl font-bold">{t("join.doneTitle")}</p>
          <p className="text-chalk/85">{t("join.doneText", { team: done.team_detail.name })}</p>
          <Link to="/me" className="btn w-fit bg-chalk text-ink hover:bg-paper">
            {t("join.toCabinet")}
          </Link>
        </div>
      )}
    </div>
  );
}
