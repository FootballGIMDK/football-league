import { useTranslation } from "react-i18next";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";

import { LANGUAGES } from "../i18n";
import { useAuth } from "../store/auth";

const NAV = [
  { to: "/", key: "nav.standings", end: true },
  { to: "/fixtures", key: "nav.fixtures" },
  { to: "/teams", key: "nav.teams" },
  { to: "/scorers", key: "nav.scorers" },
];

function LanguageSwitch() {
  const { t, i18n } = useTranslation();
  return (
    <div role="group" aria-label={t("nav.language")} className="flex rounded-full border border-line bg-white p-0.5">
      {LANGUAGES.map(({ code, label }) => {
        const active = i18n.resolvedLanguage === code;
        return (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={active}
            onClick={() => void i18n.changeLanguage(code)}
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${active ? "bg-turf text-chalk" : "text-muted hover:text-ink"}`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

const navClass = ({ isActive }: { isActive: boolean }) =>
  `whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${
    isActive ? "bg-ink text-chalk" : "text-ink hover:bg-turf-soft"
  }`;

export function Layout() {
  const { t } = useTranslation();
  const user = useAuth((s) => s.user);
  const access = useAuth((s) => s.access);
  const logout = useAuth((s) => s.logout);
  const navigate = useNavigate();

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 sm:px-6">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-3 py-5">
        <Link to="/" className="flex items-center gap-2.5" aria-label={t("nav.home")}>
          <span className="grid size-9 place-items-center rounded-full bg-turf" aria-hidden="true">
            <span className="size-3.5 rounded-full border-2 border-chalk" />
          </span>
          <span className="font-display text-lg font-bold">{t("nav.brand")}</span>
        </Link>
        <nav aria-label={t("nav.main")} className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
              {t(item.key)}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <LanguageSwitch />
          {access ? (
            <>
              <NavLink to="/me" className={navClass}>
                {user?.first_name || user?.username || t("nav.cabinet")}
              </NavLink>
              <button
                type="button"
                className="btn-ghost text-sm"
                onClick={() => {
                  logout();
                  navigate("/");
                }}
              >
                {t("nav.logout")}
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={navClass}>
                {t("nav.login")}
              </NavLink>
              <Link to="/register" className="btn py-2 text-sm">
                {t("nav.register")}
              </Link>
            </>
          )}
        </div>
      </header>
      <main className="flex-1 pb-16">
        <Outlet />
      </main>
      <footer className="flex flex-wrap justify-between gap-2 border-t border-line py-6 text-sm text-muted">
        <span>{t("nav.footer")}</span>
        <a className="hover:text-turf" href="/api/v1/docs/">
          {t("nav.apiDocs")}
        </a>
      </footer>
    </div>
  );
}
