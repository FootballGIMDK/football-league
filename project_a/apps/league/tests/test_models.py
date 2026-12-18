import pytest
from django.core.exceptions import ValidationError
from django.db import IntegrityError

from apps.league.models import Match, Membership

from .factories import (
    GoalFactory,
    MatchFactory,
    MembershipFactory,
    SeasonEntryFactory,
    SeasonFactory,
    TeamFactory,
)

pytestmark = pytest.mark.django_db


def test_str_methods():
    match = MatchFactory(home_team__name="Wolves", away_team__name="Foxes")
    assert str(match) == "Wolves – Foxes"
    assert str(match.season) == match.season.name


def test_team_cannot_play_itself_in_db():
    team = TeamFactory()
    with pytest.raises(IntegrityError):
        MatchFactory(home_team=team, away_team=team)


def test_team_cannot_play_itself_in_forms():
    team = TeamFactory()
    match = MatchFactory.build(home_team=team, away_team=team, season=SeasonFactory())
    with pytest.raises(ValidationError) as exc:
        match.full_clean()
    assert "away_team" in exc.value.message_dict


def test_finished_match_needs_score_in_db():
    with pytest.raises(IntegrityError):
        MatchFactory(status=Match.Status.FINISHED, home_score=None, away_score=None)


def test_match_teams_must_be_registered_for_season():
    season = SeasonFactory()
    home, away = TeamFactory(), TeamFactory()
    SeasonEntryFactory(season=season, team=home)  # away is NOT registered
    match = MatchFactory.build(season=season, home_team=home, away_team=away)
    with pytest.raises(ValidationError) as exc:
        match.full_clean()
    assert set(exc.value.message_dict) == {"away_team"}


def test_active_shirt_number_is_unique_in_team():
    team = TeamFactory()
    MembershipFactory(team=team, number=10)
    with pytest.raises(IntegrityError):
        MembershipFactory(team=team, number=10)


def test_pending_request_may_reuse_a_number():
    team = TeamFactory()
    MembershipFactory(team=team, number=10)
    MembershipFactory(team=team, number=10, status=Membership.Status.PENDING)


def test_goal_scorer_must_be_active_player_of_the_team():
    match = MatchFactory()
    outsider = GoalFactory.build(
        match=match, team=match.home_team, scorer=MembershipFactory().player
    )
    with pytest.raises(ValidationError) as exc:
        outsider.full_clean()
    assert "scorer" in exc.value.message_dict


def test_goal_team_must_play_in_the_match():
    match = MatchFactory()
    other_team = TeamFactory()
    player = MembershipFactory(team=other_team).player
    goal = GoalFactory.build(match=match, team=other_team, scorer=player)
    with pytest.raises(ValidationError) as exc:
        goal.full_clean()
    assert "team" in exc.value.message_dict


def test_valid_goal_passes_validation():
    match = MatchFactory()
    player = MembershipFactory(team=match.home_team).player
    GoalFactory.build(match=match, team=match.home_team, scorer=player).full_clean()
