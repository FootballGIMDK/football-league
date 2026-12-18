import type { Match } from "../api/types";
import { featuredMatch, formGuide, initials, kitColors, resultFor } from "../lib/football";

const team = (id: number) => ({ id, name: `Team ${id}`, slug: `team-${id}` });

function match(id: number, home: number, away: number, score: [number, number] | null, kickoff: string): Match {
  return {
    id,
    season: 1,
    round: id,
    home_team: home,
    away_team: away,
    home_team_detail: team(home),
    away_team_detail: team(away),
    kickoff,
    venue: "",
    home_score: score?.[0] ?? null,
    away_score: score?.[1] ?? null,
    status: score ? "finished" : "scheduled",
    goals: [],
  };
}

const matches = [
  match(1, 1, 2, [2, 0], "2026-11-01T10:00:00Z"),
  match(2, 3, 1, [1, 1], "2026-11-08T10:00:00Z"),
  match(3, 1, 4, [0, 3], "2026-11-15T10:00:00Z"),
  match(4, 2, 1, null, "2026-12-30T10:00:00Z"),
];

describe("resultFor", () => {
  it("reads the score from each side", () => {
    expect(resultFor(matches[0], 1)).toBe("W");
    expect(resultFor(matches[0], 2)).toBe("L");
    expect(resultFor(matches[1], 1)).toBe("D");
  });
  it("returns null for a match that is not played yet", () => {
    expect(resultFor(matches[3], 1)).toBeNull();
  });
});

describe("formGuide", () => {
  it("lists finished results oldest first and keeps the last ones", () => {
    expect(formGuide(matches, 1)).toEqual(["W", "D", "L"]);
    expect(formGuide(matches, 1, 2)).toEqual(["D", "L"]);
  });
});

describe("featuredMatch", () => {
  it("prefers the next scheduled match", () => {
    expect(featuredMatch(matches, new Date("2026-12-01"))?.id).toBe(4);
  });
  it("falls back to the latest finished match", () => {
    expect(featuredMatch(matches, new Date("2027-02-01"))?.id).toBe(3);
  });
});

describe("crests", () => {
  it("gives a team the same colours every time", () => {
    expect(kitColors("golden-lions")).toEqual(kitColors("golden-lions"));
  });
  it("builds initials from one or two words", () => {
    expect(initials("Golden Lions")).toBe("GL");
    expect(initials("Arsenal")).toBe("AR");
  });
});
