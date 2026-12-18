from itertools import combinations

import pytest

from apps.league.services import round_robin


@pytest.mark.parametrize("team_count", [2, 4, 5, 8])
def test_every_pair_meets_exactly_once(team_count):
    teams = list(range(team_count))
    rounds = round_robin(teams)
    played = [frozenset(pair) for round_ in rounds for pair in round_]
    assert sorted(played, key=sorted) == sorted(
        (frozenset(p) for p in combinations(teams, 2)), key=sorted
    )


@pytest.mark.parametrize("team_count", [4, 5, 8])
def test_nobody_plays_twice_in_one_round(team_count):
    for round_ in round_robin(list(range(team_count))):
        teams_in_round = [team for pair in round_ for team in pair]
        assert len(teams_in_round) == len(set(teams_in_round))


def test_round_count():
    assert len(round_robin(list(range(8)))) == 7  # even: n - 1 rounds
    assert len(round_robin(list(range(5)))) == 5  # odd: one team rests each round
