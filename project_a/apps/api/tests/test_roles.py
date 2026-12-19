"""Captain and league admin: who may review requests and handle season entries."""

import pytest
from django.contrib.auth.models import Group
from django.urls import reverse
from rest_framework.test import APIClient

from apps.league.models import Membership, SeasonEntry
from apps.league.tests.factories import (
    MembershipFactory,
    SeasonEntryFactory,
    SeasonFactory,
    TeamFactory,
)
from apps.users.tests.factories import UserFactory

pytestmark = pytest.mark.django_db


def client_for(user) -> APIClient:
    client = APIClient()
    client.force_authenticate(user)
    return client


@pytest.fixture
def team():
    return TeamFactory()


@pytest.fixture
def other_team():
    return TeamFactory()


@pytest.fixture
def league_admin():
    user = UserFactory()
    user.groups.add(Group.objects.get(name="Organizers"))
    return user


def pending(team, **extra):
    return MembershipFactory(team=team, status=Membership.Status.PENDING, number=None, **extra)


# --- Requests to join a team ---------------------------------------------------------


def test_captain_sees_only_own_team_requests(team, other_team):
    mine = pending(team)
    pending(other_team)
    response = client_for(team.captain).get(reverse("api:application-list"))
    assert response.status_code == 200
    assert [row["id"] for row in response.json()] == [mine.id]


def test_player_without_a_team_to_captain_is_forbidden(user):
    response = client_for(user).get(reverse("api:application-list"))
    assert response.status_code == 403


def test_anonymous_is_unauthorized():
    assert APIClient().get(reverse("api:application-list")).status_code == 401


def test_captain_approves_with_a_number(team):
    request = pending(team)
    url = reverse("api:application-approve", args=[request.id])
    response = client_for(team.captain).post(url, {"number": 9})
    assert response.status_code == 200
    request.refresh_from_db()
    assert (request.status, request.number) == (Membership.Status.ACTIVE, 9)


def test_approve_falls_back_to_preferred_number(team):
    request = pending(team, player=UserFactory(preferred_number=17))
    client_for(team.captain).post(reverse("api:application-approve", args=[request.id]))
    request.refresh_from_db()
    assert request.number == 17


def test_number_taken_in_team_is_a_clear_400(team):
    MembershipFactory(team=team, status=Membership.Status.ACTIVE, number=10)
    request = pending(team)
    response = client_for(team.captain).post(
        reverse("api:application-approve", args=[request.id]), {"number": 10}
    )
    assert response.status_code == 400
    assert "number" in response.json()
    request.refresh_from_db()
    assert request.status == Membership.Status.PENDING


def test_captain_rejects(team):
    request = pending(team)
    response = client_for(team.captain).post(reverse("api:application-reject", args=[request.id]))
    assert response.status_code == 200
    request.refresh_from_db()
    assert request.status == Membership.Status.REJECTED


def test_request_is_reviewed_only_once(team):
    request = pending(team)
    client = client_for(team.captain)
    client.post(reverse("api:application-reject", args=[request.id]))
    # After review it is no longer in the default "pending" list...
    assert client.post(reverse("api:application-approve", args=[request.id])).status_code == 404
    # ...and the service refuses it even when reached directly.
    response = client.post(reverse("api:application-approve", args=[request.id]) + "?status=all")
    assert response.status_code == 400


def test_captain_cannot_touch_another_team(team, other_team):
    foreign = pending(other_team)
    response = client_for(team.captain).post(reverse("api:application-approve", args=[foreign.id]))
    assert response.status_code == 404
    foreign.refresh_from_db()
    assert foreign.status == Membership.Status.PENDING


def test_league_admin_sees_and_reviews_every_team(league_admin, team, other_team):
    pending(team)
    foreign = pending(other_team)
    client = client_for(league_admin)
    assert len(client.get(reverse("api:application-list")).json()) == 2
    response = client.post(reverse("api:application-approve", args=[foreign.id]), {"number": 4})
    assert response.status_code == 200


# --- Season entries and fees ---------------------------------------------------------


def test_captain_enters_own_team_for_active_season(team):
    season = SeasonFactory(is_active=True)
    response = client_for(team.captain).post(reverse("api:season-entry-list"), {"team": team.id})
    assert response.status_code == 201
    entry = SeasonEntry.objects.get(team=team, season=season)
    assert entry.payment_status == SeasonEntry.PaymentStatus.UNPAID


def test_captain_cannot_enter_another_team(team, other_team):
    SeasonFactory(is_active=True)
    response = client_for(team.captain).post(
        reverse("api:season-entry-list"), {"team": other_team.id}
    )
    assert response.status_code == 403


def test_team_is_entered_once(team):
    season = SeasonFactory(is_active=True)
    SeasonEntryFactory(team=team, season=season)
    response = client_for(team.captain).post(reverse("api:season-entry-list"), {"team": team.id})
    assert response.status_code == 400


def test_no_active_season_is_a_400(team):
    SeasonFactory(is_active=False)
    response = client_for(team.captain).post(reverse("api:season-entry-list"), {"team": team.id})
    assert response.status_code == 400


def test_only_league_admin_confirms_payment(team, league_admin):
    entry = SeasonEntryFactory(team=team)
    url = reverse("api:season-entry-confirm-payment", args=[entry.id])
    assert client_for(team.captain).post(url).status_code == 403

    response = client_for(league_admin).post(url)
    assert response.status_code == 200
    entry.refresh_from_db()
    assert entry.payment_status == SeasonEntry.PaymentStatus.PAID
    assert entry.paid_at is not None
    # A second confirmation is refused, not silently repeated.
    assert client_for(league_admin).post(url).status_code == 400


def test_captain_lists_only_own_entries(team, other_team, league_admin):
    SeasonEntryFactory(team=team)
    SeasonEntryFactory(team=other_team)
    assert len(client_for(team.captain).get(reverse("api:season-entry-list")).json()) == 1
    assert len(client_for(league_admin).get(reverse("api:season-entry-list")).json()) == 2


# --- Roles in the profile and the Captains group -------------------------------------


def test_me_reports_roles(team, league_admin):
    captain = client_for(team.captain).get(reverse("api:me")).json()
    assert captain["captain_of"] == [{"id": team.id, "name": team.name, "slug": team.slug}]
    assert captain["is_league_admin"] is False
    admin = client_for(league_admin).get(reverse("api:me")).json()
    assert admin["captain_of"] == []
    assert admin["is_league_admin"] is True


def test_captains_group_follows_team_captain(team):
    captains = Group.objects.get(name="Captains")
    old = team.captain
    assert captains.user_set.filter(pk=old.pk).exists()

    team.captain = UserFactory()
    team.save()
    assert captains.user_set.filter(pk=team.captain.pk).exists()
    assert not captains.user_set.filter(pk=old.pk).exists()
