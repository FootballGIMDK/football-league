"""Read-only queries for the league (the "selectors" layer).

Views and API call these functions instead of building querysets themselves,
so the same logic (and the same number of SQL queries) is used everywhere.
"""

from dataclasses import dataclass

from django.core.cache import cache
from django.db.models import Count, F, Q, QuerySet, Sum

from apps.users.models import User

from .models import Goal, Match, Season, Team


@dataclass
class StandingRow:
    team: Team
    played: int = 0
    won: int = 0
    drawn: int = 0
    lost: int = 0
    goals_for: int = 0
    goals_against: int = 0

    @property
    def goal_difference(self) -> int:
        return self.goals_for - self.goals_against

    @property
    def points(self) -> int:
        return self.won * 3 + self.drawn


def get_active_season() -> Season | None:
    return Season.objects.filter(is_active=True).first() or Season.objects.first()


def _side_totals(season: Season, side: str, other: str) -> QuerySet:
    """One GROUP BY query: totals for every team when it plays as `side` (home/away)."""
    finished = Match.objects.filter(season=season, status=Match.Status.FINISHED)
    return finished.values(team_id=F(f"{side}_team")).annotate(
        played=Count("id"),
        won=Count("id", filter=Q(**{f"{side}_score__gt": F(f"{other}_score")})),
        drawn=Count("id", filter=Q(home_score=F("away_score"))),
        lost=Count("id", filter=Q(**{f"{side}_score__lt": F(f"{other}_score")})),
        goals_for=Sum(f"{side}_score"),
        goals_against=Sum(f"{other}_score"),
    )


def standings_cache_key(season_id: int) -> str:
    return f"standings:{season_id}"


def get_standings(season: Season) -> list[StandingRow]:
    """Cached league table. Signals drop the cache when a match or entry changes."""
    key = standings_cache_key(season.pk)
    rows = cache.get(key)
    if rows is None:
        rows = calculate_standings(season)
        cache.set(key, rows, timeout=60 * 60)
    return rows


def calculate_standings(season: Season) -> list[StandingRow]:
    """League table: 3 points for a win, 1 for a draw.

    Only finished matches count. Ties are broken by goal difference,
    then goals scored, then team name. Three SQL queries in total.
    """
    teams = Team.objects.filter(entries__season=season)
    rows = {team.id: StandingRow(team=team) for team in teams}
    for side, other in (("home", "away"), ("away", "home")):
        for totals in _side_totals(season, side, other):
            row = rows.get(totals["team_id"])
            if row is None:
                continue
            row.played += totals["played"]
            row.won += totals["won"]
            row.drawn += totals["drawn"]
            row.lost += totals["lost"]
            row.goals_for += totals["goals_for"] or 0
            row.goals_against += totals["goals_against"] or 0
    return sorted(
        rows.values(),
        key=lambda r: (-r.points, -r.goal_difference, -r.goals_for, r.team.name),
    )


def matches_for_season(season: Season) -> QuerySet[Match]:
    # select_related: both teams come in the same SQL query (JOIN) -> no N+1.
    return Match.objects.filter(season=season).select_related("home_team", "away_team")


def get_top_scorers(season: Season, limit: int = 10) -> QuerySet[User]:
    return (
        User.objects.filter(goals__match__season=season)
        .annotate(goal_count=Count("goals"))
        .order_by("-goal_count", "last_name")[:limit]
    )


def get_match_goals(match: Match) -> QuerySet[Goal]:
    return match.goals.select_related("scorer", "team")


def team_matches(team: Team) -> QuerySet[Match]:
    return (
        Match.objects.filter(Q(home_team=team) | Q(away_team=team))
        .select_related("home_team", "away_team", "season")
        .order_by("kickoff")
    )
