"""League domain: seasons, teams, players in teams, matches and goals."""

from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import F, Q
from django.utils.translation import gettext_lazy as _


class Season(models.Model):
    name = models.CharField(_("name"), max_length=100, unique=True)
    start_date = models.DateField(_("start date"))
    end_date = models.DateField(_("end date"))
    entry_fee = models.DecimalField(
        _("entry fee"),
        max_digits=8,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    is_active = models.BooleanField(_("active"), default=False)
    teams = models.ManyToManyField(
        "Team", through="SeasonEntry", related_name="seasons", verbose_name=_("teams")
    )

    class Meta:
        ordering = ["-start_date"]
        verbose_name = _("season")
        verbose_name_plural = _("seasons")
        constraints = [
            models.CheckConstraint(
                condition=Q(end_date__gte=F("start_date")),
                name="season_end_after_start",
            ),
        ]

    def __str__(self) -> str:
        return self.name


class Team(models.Model):
    name = models.CharField(_("name"), max_length=100, unique=True)
    slug = models.SlugField(_("slug"), max_length=100, unique=True)
    captain = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name=_("captain"),
        on_delete=models.PROTECT,
        related_name="captained_teams",
    )
    logo = models.ImageField(_("logo"), upload_to="teams/", blank=True)
    players = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        through="Membership",
        related_name="teams",
        verbose_name=_("players"),
    )
    created_at = models.DateTimeField(_("created at"), auto_now_add=True)

    class Meta:
        ordering = ["name"]
        verbose_name = _("team")
        verbose_name_plural = _("teams")

    def __str__(self) -> str:
        return self.name


class Membership(models.Model):
    """A player in a team. Created as a request (pending), the captain accepts it."""

    class Status(models.TextChoices):
        PENDING = "pending", _("Pending")
        ACTIVE = "active", _("Active")
        REJECTED = "rejected", _("Rejected")

    player = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name=_("player"),
        on_delete=models.CASCADE,
        related_name="memberships",
    )
    team = models.ForeignKey(
        Team, verbose_name=_("team"), on_delete=models.CASCADE, related_name="memberships"
    )
    number = models.PositiveSmallIntegerField(
        _("shirt number"),
        null=True,
        blank=True,
        validators=[MinValueValidator(1), MaxValueValidator(99)],
    )
    status = models.CharField(
        _("status"), max_length=10, choices=Status.choices, default=Status.PENDING
    )
    joined_at = models.DateTimeField(_("joined at"), auto_now_add=True)

    class Meta:
        ordering = ["team", "number"]
        verbose_name = _("membership")
        verbose_name_plural = _("memberships")
        constraints = [
            models.UniqueConstraint(fields=["player", "team"], name="unique_player_in_team"),
            models.UniqueConstraint(
                fields=["team", "number"],
                condition=Q(status="active"),
                name="unique_active_number_in_team",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.player} → {self.team}"


class SeasonEntry(models.Model):
    """A team registered for a season. The entry fee payment is attached here."""

    class PaymentStatus(models.TextChoices):
        UNPAID = "unpaid", _("Unpaid")
        PAID = "paid", _("Paid")

    season = models.ForeignKey(
        Season, verbose_name=_("season"), on_delete=models.CASCADE, related_name="entries"
    )
    team = models.ForeignKey(
        Team, verbose_name=_("team"), on_delete=models.CASCADE, related_name="entries"
    )
    payment_status = models.CharField(
        _("payment status"),
        max_length=10,
        choices=PaymentStatus.choices,
        default=PaymentStatus.UNPAID,
    )
    paid_at = models.DateTimeField(_("paid at"), null=True, blank=True)
    created_at = models.DateTimeField(_("created at"), auto_now_add=True)

    class Meta:
        verbose_name = _("season entry")
        verbose_name_plural = _("season entries")
        constraints = [
            models.UniqueConstraint(fields=["season", "team"], name="unique_team_in_season"),
        ]

    def __str__(self) -> str:
        return f"{self.team} @ {self.season}"


class Match(models.Model):
    class Status(models.TextChoices):
        SCHEDULED = "scheduled", _("Scheduled")
        FINISHED = "finished", _("Finished")
        CANCELLED = "cancelled", _("Cancelled")

    season = models.ForeignKey(
        Season, verbose_name=_("season"), on_delete=models.PROTECT, related_name="matches"
    )
    round = models.PositiveSmallIntegerField(_("round"), validators=[MinValueValidator(1)])
    home_team = models.ForeignKey(
        Team, verbose_name=_("home team"), on_delete=models.PROTECT, related_name="home_matches"
    )
    away_team = models.ForeignKey(
        Team, verbose_name=_("away team"), on_delete=models.PROTECT, related_name="away_matches"
    )
    kickoff = models.DateTimeField(_("kickoff"), db_index=True)
    venue = models.CharField(_("venue"), max_length=150, blank=True)
    home_score = models.PositiveSmallIntegerField(_("home score"), null=True, blank=True)
    away_score = models.PositiveSmallIntegerField(_("away score"), null=True, blank=True)
    status = models.CharField(
        _("status"), max_length=10, choices=Status.choices, default=Status.SCHEDULED
    )

    class Meta:
        ordering = ["kickoff"]
        verbose_name = _("match")
        verbose_name_plural = _("matches")
        constraints = [
            models.CheckConstraint(
                condition=~Q(home_team=F("away_team")),
                name="match_teams_differ",
            ),
            models.CheckConstraint(
                condition=~Q(status="finished")
                | Q(home_score__isnull=False, away_score__isnull=False),
                name="finished_match_has_score",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.home_team} – {self.away_team}"

    @property
    def is_finished(self) -> bool:
        return self.status == self.Status.FINISHED

    def clean(self) -> None:
        """Friendly errors for the admin and forms (the DB constraints are the last line)."""
        errors = {}
        if self.home_team_id and self.home_team_id == self.away_team_id:
            errors["away_team"] = _("A team cannot play against itself.")
        if self.is_finished and (self.home_score is None or self.away_score is None):
            errors["status"] = _("A finished match needs both scores.")
        if self.season_id:
            for field in ("home_team", "away_team"):
                team_id = getattr(self, f"{field}_id")
                if (
                    team_id
                    and not SeasonEntry.objects.filter(
                        season_id=self.season_id, team_id=team_id
                    ).exists()
                ):
                    errors[field] = _("This team is not registered for the season.")
        if errors:
            raise ValidationError(errors)


class Goal(models.Model):
    match = models.ForeignKey(
        Match, verbose_name=_("match"), on_delete=models.CASCADE, related_name="goals"
    )
    team = models.ForeignKey(
        Team, verbose_name=_("team"), on_delete=models.PROTECT, related_name="goals"
    )
    scorer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name=_("scorer"),
        on_delete=models.PROTECT,
        related_name="goals",
    )
    minute = models.PositiveSmallIntegerField(
        _("minute"), validators=[MinValueValidator(1), MaxValueValidator(130)]
    )

    class Meta:
        ordering = ["match", "minute"]
        verbose_name = _("goal")
        verbose_name_plural = _("goals")

    def __str__(self) -> str:
        return f"{self.scorer} {self.minute}'"

    def clean(self) -> None:
        errors = {}
        if (
            self.match_id
            and self.team_id
            and self.team_id
            not in (
                self.match.home_team_id,
                self.match.away_team_id,
            )
        ):
            errors["team"] = _("This team does not play in the match.")
        if (
            self.team_id
            and self.scorer_id
            and not Membership.objects.filter(
                team_id=self.team_id, player_id=self.scorer_id, status=Membership.Status.ACTIVE
            ).exists()
        ):
            errors["scorer"] = _("The scorer is not an active player of this team.")
        if errors:
            raise ValidationError(errors)
