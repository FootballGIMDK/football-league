"""Fill the database with a demo league: one season, 8 teams, players, fixtures, results.

python manage.py seed_league            # only into an empty league
python manage.py seed_league --flush    # wipe league data and seed again
"""

import random
from datetime import datetime, time, timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management.base import BaseCommand, CommandError, CommandParser
from django.db import transaction
from django.utils import timezone
from django.utils.text import slugify

from apps.league.models import Goal, Match, Membership, Season, SeasonEntry, Team
from apps.league.services import LEAGUE_ADMINS_GROUP, round_robin

User = get_user_model()

TEAM_NAMES = [
    "Forest Wolves",
    "Dnipro Waves",
    "Steel Hawks",
    "Golden Lions",
    "Night Owls",
    "Red Foxes",
    "Thunder FC",
    "Old Bridge",
]
FIRST_NAMES = "Andrii Oleh Taras Dmytro Ivan Maksym Yurii Bohdan Serhii Roman Artem Denys".split()
LAST_NAMES = "Shevchuk Koval Bondar Tkachenko Kravets Melnyk Boyko Lysenko Moroz Rudenko".split()
POSITIONS = ["GK", "DF", "DF", "DF", "MF", "MF", "FW", "FW"]  # 8 players per team
PASSWORD = "player12345"
LEAGUE_ADMIN = "league_admin"
VENUES = ["Central Stadium, pitch 1", "Central Stadium, pitch 2", "Park Arena"]


class Command(BaseCommand):
    help = "Seed a demo football league (season, teams, players, fixtures, results)."

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("--flush", action="store_true", help="Delete league data first.")
        parser.add_argument("--seed", type=int, default=42, help="Random seed (same data).")

    @transaction.atomic
    def handle(self, *args, flush: bool, seed: int, **options) -> None:
        rng = random.Random(seed)
        if flush:
            self._flush()
        elif Season.objects.exists():
            raise CommandError("League data already exists. Use --flush to recreate it.")

        season = self._create_season()
        teams = self._create_teams(rng, season)
        self._create_fixtures(rng, season, teams)
        self._create_league_admin()

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded: {len(teams)} teams, {User.objects.filter(teams__isnull=False).count()} "
                f"players, {season.matches.count()} matches, {Goal.objects.count()} goals. "
                f"League admin: {LEAGUE_ADMIN}. Password for everyone: {PASSWORD}"
            )
        )

    def _flush(self) -> None:
        # Order matters: PROTECT foreign keys must be deleted from the "child" side first.
        Goal.objects.all().delete()
        Match.objects.all().delete()
        Team.objects.all().delete()  # memberships and entries go with it (CASCADE)
        Season.objects.all().delete()
        User.objects.filter(username__startswith="player_").delete()
        User.objects.filter(username=LEAGUE_ADMIN).delete()

    def _create_season(self) -> Season:
        today = timezone.localdate()
        # Start 4 weeks ago: rounds 1-4 are played, the rest are upcoming (good for the demo).
        return Season.objects.create(
            name=f"Winter {today.year}/{str(today.year + 1)[-2:]}",
            start_date=today - timedelta(weeks=4),
            end_date=today + timedelta(weeks=5),
            entry_fee=Decimal("1500.00"),
            is_active=True,
        )

    def _create_teams(self, rng: random.Random, season: Season) -> list[Team]:
        # Every new user lands in "Players" automatically (post_save signal in apps.users);
        # the captain joins "Captains" when the team is saved (signal in apps.league).
        teams = []
        paid = SeasonEntry.PaymentStatus.PAID
        player_no = 0
        for name in TEAM_NAMES:
            squad = []
            for position in POSITIONS:
                player_no += 1
                player = User.objects.create_user(
                    username=f"player_{player_no}",
                    email=f"player_{player_no}@example.com",
                    password=PASSWORD,
                    first_name=rng.choice(FIRST_NAMES),
                    last_name=rng.choice(LAST_NAMES),
                    position=position,
                )
                squad.append(player)
            captain = squad[-1]
            team = Team.objects.create(name=name, slug=slugify(name), captain=captain)
            Membership.objects.bulk_create(
                Membership(player=p, team=team, number=n, status=Membership.Status.ACTIVE)
                for n, p in enumerate(squad, start=1)
            )
            SeasonEntry.objects.create(
                season=season,
                team=team,
                # The last team has not paid yet: something for the league admin to confirm.
                payment_status=paid if name != TEAM_NAMES[-1] else SeasonEntry.PaymentStatus.UNPAID,
                paid_at=timezone.now() if name != TEAM_NAMES[-1] else None,
            )
            teams.append(team)
        return teams

    def _create_league_admin(self) -> None:
        """A league admin for the demo: reviews every request and confirms fees in the SPA."""
        admin = User.objects.create_user(
            username=LEAGUE_ADMIN,
            email=f"{LEAGUE_ADMIN}@example.com",
            password=PASSWORD,
            first_name="Liga",
            last_name="Admin",
            is_staff=True,  # also lets them into the Django admin
        )
        admin.groups.add(Group.objects.get(name=LEAGUE_ADMINS_GROUP))

    def _create_fixtures(self, rng: random.Random, season: Season, teams: list[Team]) -> None:
        now = timezone.now()
        first_day = season.start_date
        for round_no, pairs in enumerate(round_robin(teams), start=1):
            day = first_day + timedelta(weeks=round_no - 1)
            for slot, (home, away) in enumerate(pairs):
                kickoff = timezone.make_aware(
                    datetime.combine(day, time(hour=10 + 2 * slot)),
                )
                match = Match.objects.create(
                    season=season,
                    round=round_no,
                    home_team=home,
                    away_team=away,
                    kickoff=kickoff,
                    venue=VENUES[slot % len(VENUES)],
                )
                if kickoff < now:
                    self._play(rng, match)

    def _play(self, rng: random.Random, match: Match) -> None:
        """Invent a result and the goals that make it up."""
        match.home_score = rng.choice([0, 1, 1, 2, 2, 3, 4])
        match.away_score = rng.choice([0, 0, 1, 1, 2, 3])
        match.status = Match.Status.FINISHED
        match.save()
        for team, goals in (
            (match.home_team, match.home_score),
            (match.away_team, match.away_score),
        ):
            # Goalkeepers rarely score: pick from outfield players.
            shooters = list(team.players.exclude(position="GK"))
            for minute in sorted(rng.sample(range(1, 91), goals)):
                Goal.objects.create(
                    match=match, team=team, scorer=rng.choice(shooters), minute=minute
                )
