import pytest

from apps.league import selectors
from apps.league.models import Match

from .factories import GoalFactory, MatchFactory, SeasonEntryFactory, SeasonFactory, TeamFactory

pytestmark = pytest.mark.django_db


@pytest.fixture
def league():
    season = SeasonFactory()
    a, b, c = TeamFactory(name="A"), TeamFactory(name="B"), TeamFactory(name="C")
    for team in (a, b, c):
        SeasonEntryFactory(season=season, team=team)
    return season, a, b, c


def finished(season, home, away, home_score, away_score):
    return MatchFactory(
        season=season,
        home_team=home,
        away_team=away,
        home_score=home_score,
        away_score=away_score,
        status=Match.Status.FINISHED,
    )


def test_standings_points_and_order(league):
    season, a, b, c = league
    finished(season, a, b, 2, 0)  # A wins
    finished(season, b, c, 1, 1)  # draw
    finished(season, c, a, 3, 1)  # C wins at home

    table = {row.team: row for row in selectors.get_standings(season)}
    assert (table[a].points, table[b].points, table[c].points) == (3, 1, 4)
    assert table[a].goals_for == 3 and table[a].goals_against == 3
    assert [row.team for row in selectors.get_standings(season)] == [c, a, b]


def test_scheduled_matches_do_not_count(league):
    season, a, b, _ = league
    MatchFactory(season=season, home_team=a, away_team=b)
    assert all(row.played == 0 for row in selectors.get_standings(season))


def test_tie_broken_by_goal_difference(league):
    season, a, b, c = league
    finished(season, a, c, 5, 0)
    finished(season, b, c, 1, 0)
    rows = selectors.get_standings(season)
    assert [r.team for r in rows[:2]] == [a, b]


def test_teams_without_matches_are_in_table(league):
    season, *_ = league
    assert len(selectors.get_standings(season)) == 3


def test_standings_query_count(league, django_assert_num_queries):
    season, a, b, c = league
    finished(season, a, b, 1, 0)
    finished(season, b, c, 2, 2)
    with django_assert_num_queries(3):
        selectors.get_standings(season)


def test_top_scorers(league):
    season, a, b, _ = league
    match = finished(season, a, b, 2, 0)
    goal = GoalFactory(match=match, team=a)
    GoalFactory(match=match, team=a, scorer=goal.scorer, minute=50)
    top = list(selectors.get_top_scorers(season))
    assert top[0] == goal.scorer and top[0].goal_count == 2
