from datetime import timedelta

import pytest
from django.contrib.auth.models import Group
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.league.models import Match
from apps.league.tests.factories import (
    GoalFactory,
    MatchFactory,
    SeasonEntryFactory,
    SeasonFactory,
    TeamFactory,
)
from apps.users.models import User
from apps.users.tests.factories import UserFactory

pytestmark = pytest.mark.django_db


@pytest.fixture
def api():
    return APIClient()


@pytest.fixture
def season_with_teams():
    season = SeasonFactory()
    teams = [TeamFactory(), TeamFactory()]
    for team in teams:
        SeasonEntryFactory(season=season, team=team)
    return season, teams


@pytest.fixture
def organizer():
    user = UserFactory()
    user.groups.add(Group.objects.get(name="Organizers"))
    return user


def match_payload(season, home, away, **extra):
    return {
        "season": season.pk,
        "round": 1,
        "home_team": home.pk,
        "away_team": away.pk,
        "kickoff": (timezone.now() + timedelta(days=1)).isoformat(),
        **extra,
    }


def test_jwt_flow(api, user):
    response = api.post(
        reverse("api:token_obtain_pair"), {"username": user.username, "password": "pass12345"}
    )
    assert response.status_code == 200
    access = response.data["access"]
    api.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
    me = api.get(reverse("api:me"))
    assert me.status_code == 200 and me.data["username"] == user.username


def test_me_requires_auth(api):
    assert api.get(reverse("api:me")).status_code == 401


def test_register(api):
    response = api.post(
        reverse("api:register"),
        {"username": "api_user", "email": "a@example.com", "password": "Str0ng-pass-123"},
    )
    assert response.status_code == 201
    assert "password" not in response.data


def test_register_rejects_weak_password(api):
    response = api.post(
        reverse("api:register"), {"username": "x", "email": "x@example.com", "password": "123"}
    )
    assert response.status_code == 400


def test_anonymous_can_read(api, season_with_teams):
    season, _ = season_with_teams
    assert api.get(reverse("api:season-list")).status_code == 200
    assert api.get(reverse("api:season-standings", args=[season.pk])).status_code == 200


def test_anonymous_cannot_write(api, season_with_teams):
    season, (home, away) = season_with_teams
    response = api.post(reverse("api:match-list"), match_payload(season, home, away))
    assert response.status_code == 401


def test_player_without_permission_cannot_write(api, user, season_with_teams):
    season, (home, away) = season_with_teams
    api.force_authenticate(user)
    response = api.post(reverse("api:match-list"), match_payload(season, home, away))
    assert response.status_code == 403


def test_organizer_creates_match(api, organizer, season_with_teams):
    season, (home, away) = season_with_teams
    api.force_authenticate(organizer)
    response = api.post(reverse("api:match-list"), match_payload(season, home, away))
    assert response.status_code == 201
    assert Match.objects.count() == 1


def test_model_clean_runs_in_api(api, organizer, season_with_teams):
    season, (home, _) = season_with_teams
    api.force_authenticate(organizer)
    response = api.post(reverse("api:match-list"), match_payload(season, home, home))
    assert response.status_code == 400
    assert "away_team" in response.data


def test_finished_match_needs_score(api, organizer, season_with_teams):
    season, (home, away) = season_with_teams
    api.force_authenticate(organizer)
    payload = match_payload(season, home, away, status="finished")
    assert api.post(reverse("api:match-list"), payload).status_code == 400


def test_match_filter_by_team(api, season_with_teams):
    season, (home, away) = season_with_teams
    MatchFactory(season=season, home_team=home, away_team=away)
    MatchFactory(season=season)  # other teams
    response = api.get(reverse("api:match-list"), {"team": home.slug})
    assert response.data["count"] == 1


def test_schema_and_docs(api):
    assert api.get(reverse("api:schema")).status_code == 200
    assert api.get(reverse("api:docs")).status_code == 200


def test_match_detail_includes_goals(api):
    goal = GoalFactory()
    response = api.get(reverse("api:match-detail", args=[goal.match_id]))
    assert response.status_code == 200
    assert response.data["goals"][0]["minute"] == goal.minute
    assert response.data["goals"][0]["scorer"]["username"] == goal.scorer.username


def test_my_memberships_requires_auth(api):
    assert api.get(reverse("api:my-memberships")).status_code == 401


def test_player_applies_to_team_once(api, user):
    team = TeamFactory()
    api.force_authenticate(user)
    url = reverse("api:my-memberships")

    created = api.post(url, {"team": team.pk})
    assert created.status_code == 201
    assert created.data["status"] == "pending"
    assert created.data["team_detail"]["slug"] == team.slug

    again = api.post(url, {"team": team.pk})
    assert again.status_code == 400

    mine = api.get(url)
    assert [m["team"] for m in mine.data] == [team.pk]


@pytest.mark.parametrize(
    ("language", "message"),
    [
        ("uk", "Ви вже подали заявку в цю команду."),
        ("en", "You have already applied to this team."),
    ],
)
def test_api_errors_follow_accept_language(api, user, language, message):
    team = TeamFactory()
    api.force_authenticate(user)
    url = reverse("api:my-memberships")
    api.post(url, {"team": team.pk})
    response = api.post(url, {"team": team.pk}, HTTP_ACCEPT_LANGUAGE=language)
    assert response.status_code == 400
    assert response.data["team"] == [message]


def test_register_rejects_email_in_other_case(api):
    UserFactory(email="taken@example.com")
    response = api.post(
        reverse("api:register"),
        {"username": "newbie", "email": "TAKEN@Example.com", "password": "Str0ng-pass-123"},
    )
    assert response.status_code == 400
    assert "email" in response.data


def test_register_stores_email_lowercase(api):
    api.post(
        reverse("api:register"),
        {"username": "newbie", "email": "New@Example.com", "password": "Str0ng-pass-123"},
    )
    assert User.objects.get(username="newbie").email == "new@example.com"


def test_register_rejects_password_like_username(api):
    response = api.post(
        reverse("api:register"),
        {"username": "goalkeeper77", "email": "gk@example.com", "password": "goalkeeper77x"},
    )
    assert response.status_code == 400
    assert "password" in response.data


def test_profile_email_change_ignores_case_duplicates(api, user):
    UserFactory(email="busy@example.com")
    api.force_authenticate(user)
    response = api.patch(reverse("api:me"), {"email": "BUSY@example.com"})
    assert response.status_code == 400
    assert api.patch(reverse("api:me"), {"email": user.email.upper()}).status_code == 200


@pytest.mark.parametrize(("language", "message"), [("uk", "Не знайдено."), ("en", "Not found.")])
def test_api_404_is_translated_and_hides_model_name(api, language, message):
    response = api.get(reverse("api:team-detail", args=["nope"]), HTTP_ACCEPT_LANGUAGE=language)
    assert response.status_code == 404
    assert response.data["detail"] == message
