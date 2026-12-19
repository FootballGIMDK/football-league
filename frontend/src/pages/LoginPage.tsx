import { useTranslation } from "react-i18next";
import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";

import { errorMessage } from "../api/client";
import { authApi } from "../api/endpoints";
import { AuthCard } from "../components/AuthCard";
import { GoogleButton } from "../components/GoogleButton";
import { ErrorBox } from "../components/States";
import { startSession } from "../lib/session";
import { useAuth } from "../store/auth";

export function LoginPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/me";
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const loggedIn = useAuth((s) => Boolean(s.access));
  // The message came from the server in the old language: drop it when the language changes.
  useEffect(() => setError(null), [i18n.resolvedLanguage]);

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

  if (loggedIn && !busy) return <Navigate to={from} replace />;

  return (
    <AuthCard
      title={t("auth.loginTitle")}
      aside={
        <>
          <p className="font-display text-2xl font-bold">{t("auth.loginHeadline")}</p>
          <p className="text-chalk/80">{t("auth.loginText")}</p>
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
          {t("auth.username")}
          <input name="username" autoComplete="username" required />
        </label>
        <label className="field">
          {t("auth.password")}
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <button className="btn" disabled={busy}>
          {busy ? t("auth.loggingIn") : t("auth.loginButton")}
        </button>
      </form>
      <p className="text-sm text-muted">
        {t("auth.noAccount")}{" "}
        <Link to="/register" className="font-medium text-bib-deep hover:underline">
          {t("auth.registerLink")}
        </Link>
      </p>
    </AuthCard>
  );
}
