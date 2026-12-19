export type Position = "GK" | "DF" | "MF" | "FW" | "";

export interface Player {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  position: Position;
  preferred_number: number | null;
}

export interface Profile extends Omit<Player, "preferred_number"> {
  email: string;
  phone: string;
  preferred_number: number | null;
  /** Roles, read-only: the teams this user captains and whether they run the league. */
  captain_of: TeamShort[];
  is_league_admin: boolean;
  /** Staff may open the Django admin and the API docs. */
  is_staff: boolean;
}

export interface TeamShort {
  id: number;
  name: string;
  slug: string;
}

export interface Team extends TeamShort {
  captain: Player;
  created_at: string;
}

export interface Season {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  entry_fee: string;
  is_active: boolean;
}

export interface MatchGoal {
  id: number;
  team: number;
  scorer: Player;
  minute: number;
}

export type MatchStatus = "scheduled" | "finished" | "cancelled";

export interface Match {
  id: number;
  season: number;
  round: number;
  home_team: number;
  away_team: number;
  home_team_detail: TeamShort;
  away_team_detail: TeamShort;
  kickoff: string;
  venue: string;
  home_score: number | null;
  away_score: number | null;
  status: MatchStatus;
  goals: MatchGoal[];
}

export interface StandingRow {
  team: TeamShort;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  points: number;
}

export interface Scorer extends Player {
  goal_count: number;
}

export interface Membership {
  id: number;
  player: Player;
  number: number | null;
  status: "pending" | "active" | "rejected";
}

export interface MyMembership {
  id: number;
  team: number;
  team_detail: TeamShort;
  number: number | null;
  status: Membership["status"];
  joined_at: string;
}

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface TokenPair {
  access: string;
  refresh: string;
}

/** A request to join a team, as a captain or a league admin sees it. */
export interface Application {
  id: number;
  player: Player;
  team_detail: TeamShort;
  number: number | null;
  status: Membership["status"];
  joined_at: string;
}

export interface SeasonEntry {
  id: number;
  team: number;
  team_detail: TeamShort;
  season: number;
  season_name: string;
  entry_fee: string;
  payment_status: "unpaid" | "paid";
  paid_at: string | null;
  created_at: string;
}
