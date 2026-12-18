import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { errorMessage } from "../api/client";
import { authApi } from "../api/endpoints";
import type { MyMembership, Profile } from "../api/types";
import { Crest } from "../components/Crest";
import { Empty, ErrorBox, Loading } from "../components/States";
import { useApi } from "../hooks/useApi";
import { POSITION_LABEL } from "../lib/football";
import { useAuth } from "../store/auth";

const STATUS: Record<MyMembership["status"], { label: string; className: string }> = {
  pending: { label: "Чекає на капітана", className: "bg-card-yellow/25 text-ink" },
  active: { label: "У складі", className: "bg-turf text-chalk" },
  rejected: { label: "Відхилено", className: "bg-card-red/15 text-card-red" },
};

function ProfileForm({ profile }: { profile: Profile }) {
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
      setMessage("Профіль збережено.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel grid gap-4 p-6 sm:grid-cols-2">
      <label className="field">
        Ім'я
        <input name="first_name" defaultValue={profile.first_name} />
      </label>
      <label className="field">
        Прізвище
        <input name="last_name" defaultValue={profile.last_name} />
      </label>
      <label className="field">
        Email
        <input name="email" type="email" defaultValue={profile.email} required />
      </label>
      <label className="field">
        Телефон
        <input name="phone" type="tel" defaultValue={profile.phone} />
      </label>
      <label className="field">
        Позиція
        <select name="position" defaultValue={profile.position}>
          <option value="">Не вказано</option>
          {Object.entries(POSITION_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        Бажаний номер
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
          {busy ? "Зберігаємо…" : "Зберегти профіль"}
        </button>
        {message && <span role="status" className="text-turf">{message}</span>}
      </div>
      {error && (
        <div className="sm:col-span-2">
          <ErrorBox message={error} />
        </div>
      )}
    </form>
  );
}

export function CabinetPage() {
  const { data, error, loading, reload } = useApi(
    () => Promise.all([authApi.me(), authApi.myMemberships()]),
    [],
  );
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;
  const [profile, memberships] = data;

  return (
    <div className="grid gap-10">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">
          {profile.first_name ? `Привіт, ${profile.first_name}` : "Кабінет гравця"}
        </h1>
        <p className="mt-1 text-muted">Логін {profile.username}</p>
      </div>

      <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
        <section className="grid content-start gap-3" aria-labelledby="profile">
          <h2 id="profile" className="text-lg font-bold">
            Профіль
          </h2>
          <ProfileForm profile={profile} />
        </section>

        <section className="grid content-start gap-3" aria-labelledby="my-teams">
          <div className="flex items-center justify-between">
            <h2 id="my-teams" className="text-lg font-bold">
              Мої команди
            </h2>
            <Link to="/me/join" className="text-sm font-medium text-turf hover:underline">
              Подати заявку
            </Link>
          </div>
          {memberships.length ? (
            <ul className="grid gap-2">
              {memberships.map((m) => (
                <li key={m.id} className="panel flex items-center gap-3 p-3">
                  <Crest team={m.team_detail} size="sm" />
                  <Link to={`/teams/${m.team_detail.slug}`} className="flex-1 font-medium hover:text-turf">
                    {m.team_detail.name}
                    {m.number && <span className="ml-2 text-muted">№{m.number}</span>}
                  </Link>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[m.status].className}`}>
                    {STATUS[m.status].label}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>
              Ви ще не в команді.{" "}
              <Link to="/me/join" className="font-medium text-turf hover:underline">
                Оберіть команду
              </Link>{" "}
              і подайте заявку.
            </Empty>
          )}
        </section>
      </div>
    </div>
  );
}
