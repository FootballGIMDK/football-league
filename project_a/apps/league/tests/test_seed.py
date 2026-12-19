import pytest
from django.core.management import CommandError, call_command

from apps.league.models import Goal, Match, SeasonEntry, Team
from apps.league.services import is_league_admin
from apps.users.models import User

pytestmark = pytest.mark.django_db


def test_seed_creates_a_consistent_league():
    call_command("seed_league")

    assert Team.objects.count() == 8
    assert Match.objects.count() == 28  # 8 teams, everybody once: 8 * 7 / 2
    finished = Match.objects.filter(status=Match.Status.FINISHED)
    assert finished.exists()
    assert Match.objects.filter(status=Match.Status.SCHEDULED).exists()
    # Goals add up to the scores of every finished match.
    for match in finished:
        assert match.goals.filter(team=match.home_team).count() == match.home_score
        assert match.goals.filter(team=match.away_team).count() == match.away_score
    # Every goal passes the same validation the admin uses.
    for goal in Goal.objects.all():
        goal.full_clean()


def test_seed_refuses_to_run_twice_without_flush():
    call_command("seed_league")
    with pytest.raises(CommandError):
        call_command("seed_league")


def test_seed_flush_recreates_data():
    call_command("seed_league")
    call_command("seed_league", "--flush")
    assert Team.objects.count() == 8


def test_seed_creates_roles_for_the_demo():
    call_command("seed_league")
    # Every captain is in the "Captains" group, kept in sync by the Team signal.
    for team in Team.objects.all():
        assert team.captain.groups.filter(name="Captains").exists()
    assert is_league_admin(User.objects.get(username="league_admin"))
    assert SeasonEntry.objects.filter(payment_status=SeasonEntry.PaymentStatus.UNPAID).count() == 1
