import { useTranslation } from "react-i18next";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";

import { LANGUAGES } from "../i18n";
import { BibMark } from "./BibMark";
import { useBackendUrl } from "../hooks/useBackendUrl";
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
    <div role="group" aria-label={t("nav.language")} className="flex text-xs font-semibold">
      {LANGUAGES.map(({ code, label }) => {
        const active = i18n.resolvedLanguage === code;
        return (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={active}
            onClick={() => void i18n.changeLanguage(code)}
            className={`px-2 py-1 font-display ${active ? "bg-chalk text-asphalt" : "text-chalk/70 hover:text-chalk"}`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

/** Desktop nav: the active section gets an orange stripe, like a painted line under it. */
const topNavClass = ({ isActive }: { isActive: boolean }) =>
  `whitespace-nowrap border-b-4 px-1 pt-1 pb-3 text-sm font-medium transition-colors ${
    isActive ? "border-bib text-chalk" : "border-transparent text-chalk/70 hover:text-chalk"
  }`;

/** Phone nav: a tab bar fixed to the bottom of the screen, within thumb reach. */
const tabClass = ({ isActive }: { isActive: boolean }) =>
  `flex flex-1 flex-col items-center gap-1 border-t-4 px-1 pt-2 pb-3 text-[11px] font-medium ${
    isActive ? "border-bib text-chalk" : "border-transparent text-chalk/65"
  }`;

export function Layout() {
  const { t } = useTranslation();
  const user = useAuth((s) => s.user);
  const access = useAuth((s) => s.access);
  const logout = useAuth((s) => s.logout);
  const navigate = useNavigate();
  const backendUrl = useBackendUrl();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="fence bg-asphalt text-chalk">
        <div className="mx-auto flex max-w-6xl items-end gap-x-8 px-4 pt-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 pb-3" aria-label={t("nav.home")}>
            <BibMark />
            <span className="font-display text-lg font-extrabold [font-stretch:85%]">{t("nav.brand")}</span>
          </Link>
          <nav aria-label={t("nav.main")} className="hidden gap-6 md:flex">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={topNavClass}>
                {t(item.key)}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 pb-2.5">
            <LanguageSwitch />
            {access ? (
              <>
                <NavLink to="/me" className="hidden text-sm font-medium text-chalk/85 hover:text-chalk sm:inline">
                  {user?.first_name || user?.username || t("nav.cabinet")}
                </NavLink>
                <button
                  type="button"
                  className="text-sm text-chalk/70 underline-offset-4 hover:text-chalk hover:underline"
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
                <NavLink to="/login" className="text-sm font-medium text-chalk/85 hover:text-chalk">
                  {t("nav.login")}
                </NavLink>
                <Link
                  to="/register"
                  className="rounded-box bg-bib px-3 py-1.5 text-sm font-semibold text-asphalt hover:bg-paint"
                >
                  {t("nav.register")}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-28 sm:px-6 md:pb-16">
        <Outlet />
      </main>

      <footer className="mx-auto mb-20 flex w-full max-w-6xl flex-wrap justify-between gap-2 border-t-2 border-asphalt px-4 py-6 text-sm text-muted sm:px-6 md:mb-0">
        <span>{t("nav.footer")}</span>
        {/* Staff only: the server refuses the docs to everyone else anyway. */}
        {user?.is_staff && (
          <span className="flex gap-4">
            <a className="hover:text-bib-deep" href={`${backendUrl}/api/v1/docs/`}>
              {t("nav.apiDocs")}
            </a>
            <a className="hover:text-bib-deep" href={`${backendUrl}/admin/`}>
              {t("nav.admin")}
            </a>
          </span>
        )}
      </footer>

      <nav
        aria-label={t("nav.main")}
        className="fixed inset-x-0 bottom-0 z-20 flex bg-asphalt pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {NAV.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className={tabClass}>
            {t(item.key)}
          </NavLink>
        ))}
        <NavLink to={access ? "/me" : "/login"} className={tabClass}>
          {access ? t("nav.cabinet") : t("nav.login")}
        </NavLink>
      </nav>
    </div>
  );
}
