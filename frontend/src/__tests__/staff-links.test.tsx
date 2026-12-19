import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import type { Profile } from "../api/types";
import { Layout } from "../components/Layout";
import { useAuth } from "../store/auth";

const player: Profile = {
  id: 1, username: "u", email: "u@x.com", first_name: "", last_name: "",
  phone: "", position: "", preferred_number: null,
  captain_of: [], is_league_admin: false, is_staff: false,
};

function renderLayout() {
  return render(
    <MemoryRouter>
      <Layout />
    </MemoryRouter>,
  );
}

afterEach(() => useAuth.getState().logout());

it("hides the API docs and admin links from players", () => {
  useAuth.getState().setTokens({ access: "a", refresh: "r" });
  useAuth.getState().setUser(player);
  renderLayout();
  expect(screen.queryByRole("link", { name: "Документація API" })).toBeNull();
  expect(screen.queryByRole("link", { name: "Адмінка" })).toBeNull();
});

it("shows them to staff", () => {
  useAuth.getState().setTokens({ access: "a", refresh: "r" });
  useAuth.getState().setUser({ ...player, is_staff: true });
  renderLayout();
  expect(screen.getByRole("link", { name: "Документація API" })).toHaveAttribute(
    "href",
    expect.stringMatching(/\/api\/v1\/docs\/$/),
  );
  expect(screen.getByRole("link", { name: "Адмінка" })).toBeInTheDocument();
});
