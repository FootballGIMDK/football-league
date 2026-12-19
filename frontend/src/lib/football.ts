import type { Match, Player } from "../api/types";
import { currentLanguage } from "../i18n";

/** Each team gets a stable kit colour from its slug, so crests look the same everywhere. */
const KIT_COLORS = [
  ["#1e6b45", "#f3c33b"],
  ["#2b4c9b", "#f4f7f1"],
  ["#b23a2a", "#f4f7f1"],
  ["#4a2d73", "#f3c33b"],
  ["#0f6f7a", "#f4f7f1"],
  ["#c06a12", "#14231b"],
  ["#14231b", "#f3c33b"],
  ["#8a1f4a", "#f4f7f1"],
] as const;

export function kitColors(slug: string): readonly [string, string] {
  let hash = 0;
  for (const char of slug) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return KIT_COLORS[hash % KIT_COLORS.length];
}

export function initials(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2);
  return letters.toUpperCase();
}

export type Result = "W" | "D" | "L";

/** Result of a finished match from one team's point of view. */
export function resultFor(match: Match, teamId: number): Result | null {
  if (match.status !== "finished" || match.home_score == null || match.away_score == null) {
    return null;
  }
  const own = match.home_team === teamId ? match.home_score : match.away_score;
  const other = match.home_team === teamId ? match.away_score : match.home_score;
  return own > other ? "W" : own === other ? "D" : "L";
}

/** Last `count` results of a team, oldest first (how form guides are read). */
export function formGuide(matches: Match[], teamId: number, count = 5): Result[] {
  return matches
    .filter((m) => m.home_team === teamId || m.away_team === teamId)
    .filter((m) => m.status === "finished")
    .sort((a, b) => a.kickoff.localeCompare(b.kickoff))
    .map((m) => resultFor(m, teamId))
    .filter((r): r is Result => r !== null)
    .slice(-count);
}

export const POSITIONS = ["GK", "DF", "MF", "FW"] as const;

export function playerName(player: Pick<Player, "first_name" | "last_name" | "username">) {
  const full = `${player.first_name} ${player.last_name}`.trim();
  return full || player.username;
}

const LOCALES = { uk: "uk-UA", en: "en-GB" } as const;

export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat(LOCALES[currentLanguage()], {
    weekday: "short",
    day: "numeric",
    month: "long",
  }).format(new Date(iso));
}

/** An entry fee in hryvnias, e.g. "1 500 ₴". The API sends decimals as strings. */
export function formatMoney(amount: string): string {
  return new Intl.NumberFormat(LOCALES[currentLanguage()], {
    style: "currency",
    currency: "UAH",
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat(LOCALES[currentLanguage()], {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/** Next scheduled match, or the latest finished one when the season is over. */
export function featuredMatch(matches: Match[], now = new Date()): Match | null {
  const upcoming = matches
    .filter((m) => m.status === "scheduled" && new Date(m.kickoff) >= now)
    .sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  if (upcoming.length) return upcoming[0];
  const finished = matches
    .filter((m) => m.status === "finished")
    .sort((a, b) => b.kickoff.localeCompare(a.kickoff));
  return finished[0] ?? null;
}
