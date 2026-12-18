import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { errorMessage } from "../api/client";
import { authApi } from "../api/endpoints";
import { AuthCard } from "../components/AuthCard";
import { GoogleButton } from "../components/GoogleButton";
import { ErrorBox } from "../components/States";
import { startSession } from "../lib/session";

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/me";
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function finish(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      navigate(from, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void finish(async () => {
      const tokens = await authApi.login(String(form.get("username")), String(form.get("password")));
      await startSession(tokens);
    });
  }

  return (
    <AuthCard
      title="Вхід"
      aside={
        <>
          <p className="font-display text-2xl font-bold">Повертайтесь на поле</p>
          <p className="text-chalk/80">Ваші заявки в команди й профіль гравця чекають у кабінеті.</p>
        </>
      }
    >
      <GoogleButton
        onCredential={(credential) =>
          void finish(async () => startSession(await authApi.google(credential)))
        }
      />
      {error && <ErrorBox message={error} />}
      <form onSubmit={onSubmit} className="grid gap-4">
        <label className="field">
          Логін
          <input name="username" autoComplete="username" required />
        </label>
        <label className="field">
          Пароль
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <button className="btn" disabled={busy}>
          {busy ? "Входимо…" : "Увійти"}
        </button>
      </form>
      <p className="text-sm text-muted">
        Ще немає акаунта?{" "}
        <Link to="/register" className="font-medium text-turf hover:underline">
          Зареєструватися
        </Link>
      </p>
    </AuthCard>
  );
}
