"""ProjectA -> ProjectB: client, Celery task, signals, analytics page, cache."""

from unittest import mock

import pytest
import requests
from django.urls import reverse

from apps.league import analytics_client, selectors
from apps.league.models import Match
from apps.league.tasks import push_match_result

from .factories import MatchFactory, SeasonEntryFactory, SeasonFactory, TeamFactory

pytestmark = pytest.mark.django_db


def ok_response(data, status_code=200):
    response = mock.Mock(status_code=status_code, text="")
    response.json.return_value = data
    return response


@pytest.fixture
def finished_match():
    season = SeasonFactory()
    home, away = TeamFactory(), TeamFactory()
    for team in (home, away):
        SeasonEntryFactory(season=season, team=team)
    return MatchFactory(
        season=season,
        home_team=home,
        away_team=away,
        home_score=2,
        away_score=1,
        status=Match.Status.FINISHED,
    )


def test_send_result_posts_payload_with_token(finished_match):
    with mock.patch("requests.request", return_value=ok_response({})) as request:
        analytics_client.send_result(finished_match)
    method, url = request.call_args.args
    kwargs = request.call_args.kwargs
    assert (method, url) == ("POST", "http://analytics.test/api/v1/results/")
    assert kwargs["json"]["external_id"] == finished_match.pk
    assert kwargs["json"]["home_score"] == 2
    assert kwargs["headers"]["X-Service-Token"]
    assert kwargs["timeout"]


def test_network_error_becomes_analytics_unavailable(finished_match):
    with (
        mock.patch("requests.request", side_effect=requests.ConnectionError("down")),
        pytest.raises(analytics_client.AnalyticsUnavailable),
    ):
        analytics_client.send_result(finished_match)


@pytest.mark.parametrize(
    ("status_code", "error"),
    [(503, analytics_client.AnalyticsUnavailable), (400, analytics_client.AnalyticsRejected)],
)
def test_http_errors_are_classified(finished_match, status_code, error):
    with mock.patch("requests.request", return_value=ok_response({}, status_code)):
        with pytest.raises(error):
            analytics_client.send_result(finished_match)


def test_task_retries_when_service_is_down(finished_match):
    with (
        mock.patch("requests.request", side_effect=requests.Timeout("slow")),
        mock.patch.object(push_match_result, "retry", side_effect=RuntimeError("retry")) as retry,
        pytest.raises(RuntimeError),
    ):
        push_match_result(finished_match.pk)
    assert retry.called


def test_task_skips_unfinished_match():
    match = MatchFactory()
    with mock.patch("requests.request") as request:
        push_match_result(match.pk)
    request.assert_not_called()


def test_finishing_a_match_queues_the_task(finished_match, django_capture_on_commit_callbacks):
    with (
        mock.patch("apps.league.signals.push_match_result.delay") as delay,
        django_capture_on_commit_callbacks(execute=True),
    ):
        finished_match.save()
    delay.assert_called_once_with(finished_match.pk)


def test_analytics_page_shows_data(client, finished_match):
    data = {"matches": 1, "goals": 3, "avg_goals_per_match": 3.0}
    with mock.patch("requests.request", side_effect=[ok_response(data), ok_response([])]):
        response = client.get(reverse("league:analytics"))
    assert response.status_code == 200
    assert response.context["analytics"]["summary"]["goals"] == 3


def test_analytics_page_survives_service_down(client, finished_match):
    with mock.patch("requests.request", side_effect=requests.ConnectionError("down")):
        response = client.get(reverse("league:analytics"))
    assert response.status_code == 200
    assert response.context["analytics"] is None


def test_standings_are_cached_and_invalidated(finished_match, django_assert_num_queries):
    season = finished_match.season
    selectors.get_standings(season)
    with django_assert_num_queries(0):
        selectors.get_standings(season)  # from cache
    finished_match.home_score = 0
    finished_match.save()  # signal drops the cache
    table = {row.team: row for row in selectors.get_standings(season)}
    assert table[finished_match.away_team].points == 3


def test_sync_analytics_command(finished_match):
    from django.core.management import call_command

    with mock.patch("apps.league.management.commands.sync_analytics.push_match_result") as task:
        call_command("sync_analytics", verbosity=0)
    task.delay.assert_called_once_with(finished_match.pk)
