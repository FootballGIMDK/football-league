import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { errorMessage } from "../api/client";
import { authApi } from "../api/endpoints";
import { AuthCard } from "../components/AuthCard";
import { GoogleButton } from "../components/GoogleButton";
import { ErrorBox } from "../components/States";
import { startSession } from "../lib/session";

export function RegisterPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      navigate("/me", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    void run(async () => {
      await authApi.register(form as { username: string; email: string; password: string });
      await startSession(await authApi.login(form.username, form.password));
    });
  }

  return (
    <AuthCard
      title="Реєстрація гравця"
      aside={
        <>
          <p className="font-display text-2xl font-bold">Знайдіть свою команду</p>
          <p className="text-chalk/80">
            Після реєстрації подайте заявку в команду. Капітан підтвердить її і дасть номер.
          </p>
        </>
      }
    >
      <GoogleButton
        onCredential={(credential) => void run(async () => startSession(await authApi.google(credential)))}
      />
      {error && <ErrorBox message={error} />}
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <label className="field">
          Ім'я
          <input name="first_name" autoComplete="given-name" />
        </label>
        <label className="field">
          Прізвище
          <input name="last_name" autoComplete="family-name" />
        </label>
        <label className="field sm:col-span-2">
          Логін
          <input name="username" autoComplete="username" required />
        </label>
        <label className="field sm:col-span-2">
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label className="field sm:col-span-2">
          Пароль
          <input name="password" type="password" autoComplete="new-password" minLength={8} required />
          <span className="text-xs font-normal text-muted">
            Щонайменше 8 символів, не лише цифри і не схожий на логін.
          </span>
        </label>
        <button className="btn sm:col-span-2" disabled={busy}>
          {busy ? "Створюємо акаунт…" : "Створити акаунт"}
        </button>
      </form>
      <p className="text-sm text-muted">
        Уже зареєстровані?{" "}
        <Link to="/login" className="font-medium text-turf hover:underline">
          Увійти
        </Link>
      </p>
    </AuthCard>
  );
}
