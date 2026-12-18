import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { StandingsTable } from "../components/StandingsTable";

const row = (id: number, name: string, points: number) => ({
  team: { id, name, slug: name.toLowerCase().replace(" ", "-") },
  played: 3, won: 1, drawn: 0, lost: 2, goals_for: 4, goals_against: 5,
  goal_difference: -1, points,
});

it("renders teams in the given order with links and points", () => {
  render(
    <MemoryRouter>
      <StandingsTable rows={[row(1, "Golden Lions", 9), row(2, "Red Foxes", 3)]} matches={[]} />
    </MemoryRouter>,
  );
  const rows = screen.getAllByRole("row").slice(1);
  expect(within(rows[0]).getByRole("link", { name: /Golden Lions/ })).toHaveAttribute(
    "href",
    "/teams/golden-lions",
  );
  expect(within(rows[0]).getByText("9")).toBeInTheDocument();
  expect(within(rows[1]).getByText("Red Foxes")).toBeInTheDocument();
});
