import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";

import { useAuth } from "../store/auth";

const NAV = [
  { to: "/", label: "Таблиця", end: true },
  { to: "/fixtures", label: "Календар" },
  { to: "/teams", label: "Команди" },
  { to: "/scorers", label: "Бомбардири" },
];

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-4 py-2 text-sm font-medium transition-colors ${
    isActive ? "bg-ink text-chalk" : "text-ink hover:bg-turf-soft"
  }`;

export function Layout() {
  const user = useAuth((s) => s.user);
  const access = useAuth((s) => s.access);
  const logout = useAuth((s) => s.logout);
  const navigate = useNavigate();

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 sm:px-6">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-3 py-5">
        <Link to="/" className="flex items-center gap-2.5" aria-label="Ліга, на головну">
          <span className="grid size-9 place-items-center rounded-full bg-turf" aria-hidden="true">
            <span className="size-3.5 rounded-full border-2 border-chalk" />
          </span>
          <span className="font-display text-lg font-bold">Ліга</span>
        </Link>
        <nav aria-label="Основна навігація" className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {access ? (
            <>
              <NavLink to="/me" className={navClass}>
                {user?.first_name || user?.username || "Кабінет"}
              </NavLink>
              <button
                type="button"
                className="btn-ghost text-sm"
                onClick={() => {
                  logout();
                  navigate("/");
                }}
              >
                Вийти
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={navClass}>
                Увійти
              </NavLink>
              <Link to="/register" className="btn py-2 text-sm">
                Зареєструватися
              </Link>
            </>
          )}
        </div>
      </header>
      <main className="flex-1 pb-16">
        <Outlet />
      </main>
      <footer className="flex flex-wrap justify-between gap-2 border-t border-line py-6 text-sm text-muted">
        <span>Аматорська футбольна ліга</span>
        <a className="hover:text-turf" href="/api/v1/docs/">
          Документація API
        </a>
      </footer>
    </div>
  );
}
