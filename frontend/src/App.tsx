import type { ReactNode } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import { Layout } from "./components/Layout";
import { CabinetPage } from "./pages/CabinetPage";
import { FixturesPage } from "./pages/FixturesPage";
import { HomePage } from "./pages/HomePage";
import { JoinTeamPage } from "./pages/JoinTeamPage";
import { LoginPage } from "./pages/LoginPage";
import { MatchPage } from "./pages/MatchPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { RegisterPage } from "./pages/RegisterPage";
import { ScorersPage } from "./pages/ScorersPage";
import { TeamPage } from "./pages/TeamPage";
import { TeamsPage } from "./pages/TeamsPage";
import { useAuth } from "./store/auth";

/** Private route: without a token the user goes to /login and comes back afterwards. */
function RequireAuth({ children }: { children: ReactNode }) {
  const access = useAuth((s) => s.access);
  const location = useLocation();
  if (!access) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return children;
}

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="fixtures" element={<FixturesPage />} />
        <Route path="teams" element={<TeamsPage />} />
        <Route path="teams/:slug" element={<TeamPage />} />
        <Route path="matches/:id" element={<MatchPage />} />
        <Route path="scorers" element={<ScorersPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="me" element={<RequireAuth><CabinetPage /></RequireAuth>} />
        <Route path="me/join" element={<RequireAuth><JoinTeamPage /></RequireAuth>} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
