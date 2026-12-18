import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { errorMessage } from "../api/client";
import { authApi, leagueApi } from "../api/endpoints";
import type { MyMembership, Team } from "../api/types";
import { Crest } from "../components/Crest";
import { ErrorBox, Loading } from "../components/States";
import { useApi } from "../hooks/useApi";
import { playerName } from "../lib/football";

const STEPS = ["Команда", "Підтвердження", "Готово"];

/**
 * Joining a team in three steps (the league's version of cart → checkout → done):
 * pick a team, confirm the request with a shirt number, see the result.
 */
export function JoinTeamPage() {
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
  const preselected = teams.find((t) => t.slug === params.get("team") && !applied.has(t.id));
  const team = selected ?? preselected ?? null;
  const step = done ? 2 : team ? 1 : 0;

  async function submit() {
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
      <h1 className="text-2xl font-bold sm:text-3xl">Заявка в команду</h1>

      <ol className="flex gap-2" aria-label="Кроки">
        {STEPS.map((label, i) => (
          <li
            key={label}
            aria-current={i === step ? "step" : undefined}
            className={`flex flex-1 items-center gap-2 rounded-full px-3 py-2 text-sm font-medium ${
              i === step ? "bg-ink text-chalk" : i < step ? "bg-turf-soft text-turf" : "border border-line text-muted"
            }`}
          >
            <span className="font-display">{i + 1}</span>
            {label}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <ul className="grid gap-2 sm:grid-cols-2">
          {teams.map((t) => {
            const already = applied.has(t.id);
            return (
              <li key={t.id}>
                <button
                  type="button"
                  disabled={already}
                  onClick={() => setSelected(t)}
                  className="panel flex w-full items-center gap-3 p-4 text-left enabled:hover:border-turf disabled:opacity-50"
                >
                  <Crest team={t} />
                  <span className="grid flex-1">
                    <span className="font-medium">{t.name}</span>
                    <span className="text-sm text-muted">
                      {already ? "Заявку вже подано" : `Капітан: ${playerName(t.captain)}`}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {step === 1 && team && (
        <div className="panel grid gap-6 p-6">
          <div className="flex items-center gap-4">
            <Crest team={team} size="lg" />
            <div>
              <p className="font-display text-xl font-bold">{team.name}</p>
              <p className="text-muted">Заявку розгляне капітан {playerName(team.captain)}.</p>
            </div>
          </div>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">Гравець</dt>
              <dd className="font-medium">{playerName(me)}</dd>
            </div>
            <div>
              <dt className="text-muted">Email</dt>
              <dd className="font-medium">{me.email}</dd>
            </div>
          </dl>
          <label className="field max-w-48">
            Номер на футболці
            <input
              type="number"
              min={1}
              max={99}
              value={number}
              placeholder={me.preferred_number ? String(me.preferred_number) : "Будь-який"}
              onChange={(e) => setNumber(e.target.value)}
            />
          </label>
          {submitError && <ErrorBox message={submitError} />}
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn" onClick={submit} disabled={busy}>
              {busy ? "Надсилаємо…" : "Надіслати заявку"}
            </button>
            <button type="button" className="btn-ghost" onClick={() => setSelected(null)}>
              Обрати іншу команду
            </button>
          </div>
        </div>
      )}

      {step === 2 && done && (
        <div className="grid gap-4 rounded-panel bg-turf p-8 text-chalk">
          <p className="font-display text-2xl font-bold">Заявку надіслано</p>
          <p className="text-chalk/85">
            Команда {done.team_detail.name}. Статус: чекає на капітана. Коли її приймуть, команда
            з'явиться у вашому кабінеті зі статусом «У складі».
          </p>
          <Link to="/me" className="btn w-fit bg-chalk text-ink hover:bg-white">
            До кабінету
          </Link>
        </div>
      )}
    </div>
  );
}
