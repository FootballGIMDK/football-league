import { api } from "./client";
import type {
  Application,
  Match,
  Membership,
  MyMembership,
  Paginated,
  Profile,
  Scorer,
  Season,
  SeasonEntry,
  StandingRow,
  Team,
  TokenPair,
} from "./types";

/** DRF returns absolute "next" links; keep only the path so it goes through our proxy. */
function toApiPath(url: string): string {
  const { pathname, search } = new URL(url, window.location.origin);
  return pathname.replace(/^\/api\/v1/, "") + search;
}

async function fetchAll<T>(path: string, params?: Record<string, string | number>): Promise<T[]> {
  const items: T[] = [];
  let next: string | null = path;
  let first = true;
  while (next) {
    const response: { data: Paginated<T> } = await api.get<Paginated<T>>(next, {
      params: first ? params : undefined,
    });
    items.push(...response.data.results);
    next = response.data.next ? toApiPath(response.data.next) : null;
    first = false;
  }
  return items;
}

export const leagueApi = {
  seasons: () => fetchAll<Season>("/seasons/"),
  async activeSeason(): Promise<Season | null> {
    const seasons = await this.seasons();
    return seasons.find((s) => s.is_active) ?? seasons[0] ?? null;
  },
  standings: (seasonId: number) =>
    api.get<StandingRow[]>(`/seasons/${seasonId}/standings/`).then((r) => r.data),
  topScorers: (seasonId: number) =>
    api.get<Scorer[]>(`/seasons/${seasonId}/top-scorers/`).then((r) => r.data),
  matches: (params: { season?: number; team?: string; status?: string }) =>
    fetchAll<Match>("/matches/", { ordering: "kickoff", ...params }),
  match: (id: number) => api.get<Match>(`/matches/${id}/`).then((r) => r.data),
  teams: () => fetchAll<Team>("/teams/", { ordering: "name" }),
  team: (slug: string) => api.get<Team>(`/teams/${slug}/`).then((r) => r.data),
  players: (slug: string) =>
    api.get<Membership[]>(`/teams/${slug}/players/`).then((r) => r.data),
};

export const authApi = {
  login: (username: string, password: string) =>
    api.post<TokenPair>("/auth/token/", { username, password }).then((r) => r.data),
  register: (payload: {
    username: string;
    email: string;
    password: string;
    first_name?: string;
    last_name?: string;
  }) => api.post("/auth/register/", payload).then((r) => r.data),
  google: (credential: string) =>
    api
      .post<TokenPair & { created: boolean }>("/auth/google/", { credential })
      .then((r) => r.data),
  config: () =>
    api
      .get<{ google_client_id: string; backend_url: string }>("/auth/config/")
      .then((r) => r.data),
  me: () => api.get<Profile>("/me/").then((r) => r.data),
  updateMe: (patch: Partial<Profile>) => api.patch<Profile>("/me/", patch).then((r) => r.data),
  myMemberships: () => api.get<MyMembership[]>("/me/memberships/").then((r) => r.data),
  applyToTeam: (team: number, number?: number | null) =>
    api
      .post<MyMembership>("/me/memberships/", { team, number: number ?? null })
      .then((r) => r.data),
};

/** Captain and league admin actions. The server decides which teams each user sees. */
export const rolesApi = {
  applications: () => api.get<Application[]>("/applications/").then((r) => r.data),
  approve: (id: number, number: number | null) =>
    api.post<Application>(`/applications/${id}/approve/`, { number }).then((r) => r.data),
  reject: (id: number) =>
    api.post<Application>(`/applications/${id}/reject/`).then((r) => r.data),
  entries: () => api.get<SeasonEntry[]>("/season-entries/").then((r) => r.data),
  enterTeam: (team: number) =>
    api.post<SeasonEntry>("/season-entries/", { team }).then((r) => r.data),
  confirmPayment: (id: number) =>
    api.post<SeasonEntry>(`/season-entries/${id}/confirm-payment/`).then((r) => r.data),
};
