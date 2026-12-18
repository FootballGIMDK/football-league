import pytest
from django.core.cache import cache
from django.urls import reverse
from rest_framework.test import APIClient

from apps.analytics.models import MatchResult

pytestmark = pytest.mark.django_db(transaction=True)

TOKEN = {"HTTP_X_SERVICE_TOKEN": "dev-service-token"}


@pytest.fixture(autouse=True)
def clear_cache():
    cache.clear()


@pytest.fixture
def api():
    return APIClient()


def payload(external_id=1, home=2, away=1, home_team="Wolves", away_team="Lions"):
    return {
        "external_id": external_id,
        "season": "2026/27",
        "home_team": home_team,
        "away_team": away_team,
        "home_score": home,
        "away_score": away,
        "played_at": "2026-12-01T12:00:00Z",
    }


def test_post_requires_token(api):
    assert api.post(reverse("results"), payload(), format="json").status_code == 403


def test_wrong_token_rejected(api):
    response = api.post(reverse("results"), payload(), format="json", HTTP_X_SERVICE_TOKEN="nope")
    assert response.status_code == 403


def test_create_then_update_is_idempotent(api):
    first = api.post(reverse("results"), payload(), format="json", **TOKEN)
    again = api.post(reverse("results"), payload(home=3), format="json", **TOKEN)
    assert (first.status_code, again.status_code) == (201, 200)
    assert MatchResult.objects.count() == 1
    assert MatchResult.objects.get().home_score == 3


def test_invalid_payload(api):
    bad = payload()
    del bad["home_score"]
    assert api.post(reverse("results"), bad, format="json", **TOKEN).status_code == 400


def test_summary_and_cache_rebuild(api):
    api.post(reverse("results"), payload(1, 2, 1), format="json", **TOKEN)
    api.post(reverse("results"), payload(2, 0, 0), format="json", **TOKEN)
    summary = api.get(reverse("summary")).json()
    assert summary["matches"] == 2
    assert summary["goals"] == 3
    assert summary["home_win_pct"] == 50.0 and summary["draw_pct"] == 50.0
    # A new result rebuilds the cached summary via the Celery task (eager in tests).
    api.post(reverse("results"), payload(3, 0, 4), format="json", **TOKEN)
    assert api.get(reverse("summary")).json()["matches"] == 3
    assert api.get(reverse("summary"), {"season": "2026/27"}).json()["matches"] == 3


def test_team_stats(api):
    api.post(reverse("results"), payload(1, 2, 0), format="json", **TOKEN)
    rows = {row["team"]: row for row in api.get(reverse("team-stats")).json()}
    assert rows["Wolves"]["scored"] == 2 and rows["Wolves"]["clean_sheets"] == 1
    assert rows["Lions"]["conceded"] == 2


def test_empty_summary(api):
    assert api.get(reverse("summary")).json()["matches"] == 0


def test_health_and_docs(api):
    assert api.get("/health/").status_code == 200
    assert api.get(reverse("docs")).status_code == 200
