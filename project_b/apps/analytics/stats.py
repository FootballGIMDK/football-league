"""Statistics over received results. Cached in Redis, rebuilt by a Celery task."""

from typing import Any

from django.core.cache import cache
from django.db.models import Avg, Count, F, Q, Sum

from .models import MatchResult

SUMMARY_KEY = "summary:{season}"


def compute_summary(season: str | None = None) -> dict[str, Any]:
    results = MatchResult.objects.all()
    if season:
        results = results.filter(season=season)
    data = results.aggregate(
        matches=Count("id"),
        goals=Sum(F("home_score") + F("away_score")),
        avg_goals=Avg(F("home_score") + F("away_score")),
        home_wins=Count("id", filter=Q(home_score__gt=F("away_score"))),
        draws=Count("id", filter=Q(home_score=F("away_score"))),
        away_wins=Count("id", filter=Q(home_score__lt=F("away_score"))),
    )
    matches = data["matches"] or 0
    biggest = max(
        results, key=lambda r: (abs(r.home_score - r.away_score), r.total_goals), default=None
    )
    return {
        "season": season,
        "matches": matches,
        "goals": data["goals"] or 0,
        "avg_goals_per_match": round(data["avg_goals"] or 0, 2),
        "home_win_pct": round(100 * data["home_wins"] / matches, 1) if matches else 0,
        "draw_pct": round(100 * data["draws"] / matches, 1) if matches else 0,
        "away_win_pct": round(100 * data["away_wins"] / matches, 1) if matches else 0,
        "biggest_win": str(biggest) if biggest else None,
    }


def get_summary(season: str | None = None) -> dict[str, Any]:
    key = SUMMARY_KEY.format(season=season or "all")
    summary = cache.get(key)
    if summary is None:
        summary = compute_summary(season)
        cache.set(key, summary, timeout=60 * 60)
    return summary


def team_stats(season: str | None = None) -> list[dict[str, Any]]:
    results = MatchResult.objects.all()
    if season:
        results = results.filter(season=season)
    teams: dict[str, dict[str, Any]] = {}
    for r in results:
        for team, scored, conceded in (
            (r.home_team, r.home_score, r.away_score),
            (r.away_team, r.away_score, r.home_score),
        ):
            row = teams.setdefault(
                team, {"team": team, "matches": 0, "scored": 0, "conceded": 0, "clean_sheets": 0}
            )
            row["matches"] += 1
            row["scored"] += scored
            row["conceded"] += conceded
            row["clean_sheets"] += conceded == 0
    for row in teams.values():
        row["avg_scored"] = round(row["scored"] / row["matches"], 2)
    return sorted(teams.values(), key=lambda row: (-row["avg_scored"], row["team"]))
