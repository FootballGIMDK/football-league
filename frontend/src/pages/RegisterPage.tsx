import { useTranslation } from "react-i18next";
import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { errorMessage } from "../api/client";
import { authApi } from "../api/endpoints";
import { AuthCard } from "../components/AuthCard";
import { GoogleButton } from "../components/GoogleButton";
import { ErrorBox } from "../components/States";
import { startSession } from "../lib/session";
import { useAuth } from "../store/auth";

export function RegisterPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const loggedIn = useAuth((s) => Boolean(s.access));
  useEffect(() => setError(null), [i18n.resolvedLanguage]);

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

  if (loggedIn && !busy) return <Navigate to="/me" replace />;

  return (
    <AuthCard
      title={t("auth.registerTitle")}
      aside={
        <>
          <p className="font-display text-2xl font-bold">{t("auth.registerHeadline")}</p>
          <p className="text-chalk/80">{t("auth.registerText")}</p>
        </>
      }
    >
      <GoogleButton
        onCredential={(credential) => void run(async () => startSession(await authApi.google(credential)))}
      />
      {error && <ErrorBox message={error} />}
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <label className="field">
          {t("auth.firstName")}
          <input name="first_name" autoComplete="given-name" />
        </label>
        <label className="field">
          {t("auth.lastName")}
          <input name="last_name" autoComplete="family-name" />
        </label>
        <label className="field sm:col-span-2">
          {t("auth.username")}
          <input name="username" autoComplete="username" required />
        </label>
        <label className="field sm:col-span-2">
          {t("auth.email")}
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label className="field sm:col-span-2">
          {t("auth.password")}
          <input name="password" type="password" autoComplete="new-password" minLength={8} required />
          <span className="text-xs font-normal text-muted">
            {t("auth.passwordHint")}
          </span>
        </label>
        <button className="btn sm:col-span-2" disabled={busy}>
          {busy ? t("auth.registering") : t("auth.registerButton")}
        </button>
      </form>
      <p className="text-sm text-muted">
        {t("auth.haveAccount")}{" "}
        <Link to="/login" className="font-medium text-bib-deep hover:underline">
          {t("auth.loginLink")}
        </Link>
      </p>
    </AuthCard>
  );
}
