import pytest
from django.core.management import call_command
from django.urls import reverse

from apps.league.models import Match, Team

pytestmark = pytest.mark.django_db


@pytest.fixture
def seeded():
    call_command("seed_league", verbosity=0)


def test_home_without_data(client):
    response = client.get(reverse("league:home"))
    assert response.status_code == 200


PAGES = ["league:home", "league:fixtures", "league:team_list", "league:scorers"]


@pytest.mark.parametrize("name", PAGES)
def test_public_pages(client, seeded, name):
    assert client.get(reverse(name)).status_code == 200


def test_home_shows_standings(client, seeded):
    response = client.get(reverse("league:home"))
    assert len(response.context["standings"]) == 8


def test_team_and_match_detail(client, seeded):
    team = Team.objects.first()
    match = Match.objects.first()
    assert client.get(reverse("league:team_detail", args=[team.slug])).status_code == 200
    assert client.get(reverse("league:match_detail", args=[match.pk])).status_code == 200


def test_unknown_season_is_404(client, seeded):
    assert client.get(reverse("league:home"), {"season": 999}).status_code == 404


def test_team_detail_no_n_plus_one(client, seeded, django_assert_max_num_queries):
    team = Team.objects.first()
    # 8 players in the squad, but the number of queries does not depend on it.
    with django_assert_max_num_queries(5):
        client.get(reverse("league:team_detail", args=[team.slug]))


def test_pages_are_translated(client, seeded):
    assert "Турнірна таблиця" in client.get("/uk/").content.decode()
    assert "Standings" in client.get("/en/").content.decode()
