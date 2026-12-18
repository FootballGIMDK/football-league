"""HTTP client for ProjectB (analytics service).

Every call has a timeout, every failure is logged and turned into one
exception type, so callers decide: the Celery task retries, the page shows
a fallback.
"""

import logging
from typing import Any

import requests
from django.conf import settings

from .models import Match

logger = logging.getLogger(__name__)

TIMEOUT = (3, 5)  # seconds: connect, read


class AnalyticsError(Exception):
    """Base class for problems with ProjectB."""


class AnalyticsUnavailable(AnalyticsError):
    """Temporary problem (timeout, connection, 5xx): worth retrying."""


class AnalyticsRejected(AnalyticsError):
    """ProjectB refused the data (4xx): a retry would fail the same way."""


def _request(method: str, path: str, **kwargs: Any) -> Any:
    url = f"{settings.ANALYTICS_URL.rstrip('/')}/api/v1/{path}"
    try:
        response = requests.request(
            method,
            url,
            timeout=TIMEOUT,
            headers={"X-Service-Token": settings.ANALYTICS_SERVICE_TOKEN},
            **kwargs,
        )
    except requests.RequestException as exc:
        logger.warning("Analytics %s %s failed: %s", method, url, exc)
        raise AnalyticsUnavailable(str(exc)) from exc
    if response.status_code >= 500:
        logger.warning("Analytics %s %s: server error %s", method, url, response.status_code)
        raise AnalyticsUnavailable(f"HTTP {response.status_code}")
    if response.status_code >= 400:
        logger.error(
            "Analytics %s %s rejected: %s %s", method, url, response.status_code, response.text
        )
        raise AnalyticsRejected(f"HTTP {response.status_code}")
    return response.json()


def match_payload(match: Match) -> dict[str, Any]:
    return {
        "external_id": match.pk,
        "season": match.season.name,
        "home_team": match.home_team.name,
        "away_team": match.away_team.name,
        "home_score": match.home_score,
        "away_score": match.away_score,
        "played_at": match.kickoff.isoformat(),
    }


def send_result(match: Match) -> dict[str, Any]:
    return _request("POST", "results/", json=match_payload(match))


def get_summary(season: str) -> dict[str, Any]:
    return _request("GET", "stats/summary/", params={"season": season})


def get_team_stats(season: str) -> list[dict[str, Any]]:
    return _request("GET", "stats/teams/", params={"season": season})
