from datetime import date, timedelta

import factory
from django.utils import timezone

from apps.league.models import Goal, Match, Membership, Season, SeasonEntry, Team
from apps.users.tests.factories import UserFactory


class SeasonFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Season

    name = factory.Sequence(lambda n: f"Season {n}")
    start_date = date(2026, 9, 1)
    end_date = date(2027, 5, 31)
    is_active = True


class TeamFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Team

    name = factory.Sequence(lambda n: f"Team {n}")
    slug = factory.Sequence(lambda n: f"team-{n}")
    captain = factory.SubFactory(UserFactory)


class MembershipFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Membership

    player = factory.SubFactory(UserFactory)
    team = factory.SubFactory(TeamFactory)
    number = factory.Sequence(lambda n: n % 99 + 1)
    status = Membership.Status.ACTIVE


class SeasonEntryFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = SeasonEntry

    season = factory.SubFactory(SeasonFactory)
    team = factory.SubFactory(TeamFactory)


class MatchFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Match

    season = factory.SubFactory(SeasonFactory)
    round = 1
    home_team = factory.SubFactory(TeamFactory)
    away_team = factory.SubFactory(TeamFactory)
    kickoff = factory.LazyFunction(lambda: timezone.now() + timedelta(days=3))


class GoalFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Goal

    match = factory.SubFactory(MatchFactory)
    team = factory.SelfAttribute("match.home_team")
    scorer = factory.SubFactory(UserFactory)
    minute = 10
