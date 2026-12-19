"""DRF serializers: model <-> JSON, plus validation."""

import copy
from typing import Any

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from apps.league.models import Goal, Match, Membership, Season, SeasonEntry, Team
from apps.league.services import is_league_admin
from apps.users.models import User, clean_unique_email


class ModelCleanMixin:
    """Run the model's clean() inside DRF validation.

    The admin calls full_clean() automatically, DRF does not. Without this mixin
    the API would let through "a team plays against itself" until the DB
    constraint fails with a 500 error; with it the client gets a clear 400.
    """

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        attrs = super().validate(attrs)  # type: ignore[misc]
        instance = copy.copy(self.instance) if self.instance else self.Meta.model()  # type: ignore[attr-defined]
        for field, value in attrs.items():
            setattr(instance, field, value)
        try:
            instance.clean()
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.message_dict) from exc
        return attrs


class PlayerSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "username", "first_name", "last_name", "position", "preferred_number")


class ProfileSerializer(serializers.ModelSerializer):
    # Roles, read-only: the SPA shows the "My team" and "League" tabs from them.
    captain_of = serializers.SerializerMethodField()
    is_league_admin = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "phone",
            "position",
            "preferred_number",
            "captain_of",
            "is_league_admin",
            "is_staff",
        )
        read_only_fields = ("id", "username", "is_staff")

    def get_captain_of(self, user: User) -> list[dict[str, Any]]:
        return TeamShortSerializer(user.captained_teams.order_by("name"), many=True).data

    def get_is_league_admin(self, user: User) -> bool:
        return is_league_admin(user)

    def validate_email(self, value: str) -> str:
        try:
            return clean_unique_email(value, self.instance)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.messages) from exc


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, style={"input_type": "password"})

    class Meta:
        model = User
        fields = ("id", "username", "email", "password", "first_name", "last_name", "position")

    def validate_email(self, value: str) -> str:
        try:
            return clean_unique_email(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.messages) from exc

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        # The same AUTH_PASSWORD_VALIDATORS as the site. The validators get an unsaved
        # user, so "password too similar to the username/email" works here too.
        candidate = User(**{k: v for k, v in attrs.items() if k != "password"})
        try:
            validate_password(attrs["password"], candidate)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": exc.messages}) from exc
        return attrs

    def create(self, validated_data: dict[str, Any]) -> User:
        # create_user hashes the password; never store it as plain text.
        return User.objects.create_user(**validated_data)


class SeasonSerializer(ModelCleanMixin, serializers.ModelSerializer):
    class Meta:
        model = Season
        fields = ("id", "name", "start_date", "end_date", "entry_fee", "is_active")


class TeamShortSerializer(serializers.ModelSerializer):
    class Meta:
        model = Team
        fields = ("id", "name", "slug")


class TeamSerializer(serializers.ModelSerializer):
    captain = PlayerSerializer(read_only=True)
    captain_id = serializers.PrimaryKeyRelatedField(
        source="captain", queryset=User.objects.all(), write_only=True
    )

    class Meta:
        model = Team
        fields = ("id", "name", "slug", "captain", "captain_id", "created_at")


class MembershipSerializer(serializers.ModelSerializer):
    player = PlayerSerializer(read_only=True)

    class Meta:
        model = Membership
        fields = ("id", "player", "number", "status")


class MyMembershipSerializer(serializers.ModelSerializer):
    """A player's own request to join a team. The captain/organizer accepts it later."""

    team_detail = TeamShortSerializer(source="team", read_only=True)

    class Meta:
        model = Membership
        fields = ("id", "team", "team_detail", "number", "status", "joined_at")
        read_only_fields = ("status", "joined_at")

    def validate_team(self, team: Team) -> Team:
        player = self.context["request"].user
        if Membership.objects.filter(player=player, team=team).exists():
            raise serializers.ValidationError(_("You have already applied to this team."))
        return team


class ApplicationSerializer(serializers.ModelSerializer):
    """A request to join a team, as the captain or a league admin sees it."""

    player = PlayerSerializer(read_only=True)
    team_detail = TeamShortSerializer(source="team", read_only=True)

    class Meta:
        model = Membership
        fields = ("id", "player", "team_detail", "number", "status", "joined_at")


class ReviewSerializer(serializers.Serializer):
    """Body of "approve": an optional shirt number."""

    number = serializers.IntegerField(min_value=1, max_value=99, required=False, allow_null=True)


class SeasonEntrySerializer(serializers.ModelSerializer):
    """A team entered for a season, with the state of its entry fee.

    The season is not sent by the client: entries go to the active season.
    """

    team_detail = TeamShortSerializer(source="team", read_only=True)
    season_name = serializers.CharField(source="season.name", read_only=True)
    entry_fee = serializers.DecimalField(
        source="season.entry_fee", max_digits=8, decimal_places=2, read_only=True
    )

    class Meta:
        model = SeasonEntry
        fields = (
            "id",
            "team",
            "team_detail",
            "season",
            "season_name",
            "entry_fee",
            "payment_status",
            "paid_at",
            "created_at",
        )
        read_only_fields = ("season", "payment_status", "paid_at", "created_at")


class MatchGoalSerializer(serializers.ModelSerializer):
    """A goal inside a match: who scored, for which team and when."""

    scorer = PlayerSerializer(read_only=True)

    class Meta:
        model = Goal
        fields = ("id", "team", "scorer", "minute")


class MatchSerializer(ModelCleanMixin, serializers.ModelSerializer):
    home_team_detail = TeamShortSerializer(source="home_team", read_only=True)
    away_team_detail = TeamShortSerializer(source="away_team", read_only=True)
    goals = MatchGoalSerializer(many=True, read_only=True)

    class Meta:
        model = Match
        fields = (
            "id",
            "season",
            "round",
            "home_team",
            "away_team",
            "home_team_detail",
            "away_team_detail",
            "kickoff",
            "venue",
            "home_score",
            "away_score",
            "status",
            "goals",
        )


class GoalSerializer(ModelCleanMixin, serializers.ModelSerializer):
    class Meta:
        model = Goal
        fields = ("id", "match", "team", "scorer", "minute")


class StandingRowSerializer(serializers.Serializer):
    """Not a ModelSerializer: StandingRow is a dataclass computed in selectors."""

    team = TeamShortSerializer()
    played = serializers.IntegerField()
    won = serializers.IntegerField()
    drawn = serializers.IntegerField()
    lost = serializers.IntegerField()
    goals_for = serializers.IntegerField()
    goals_against = serializers.IntegerField()
    goal_difference = serializers.IntegerField()
    points = serializers.IntegerField()


class ScorerSerializer(PlayerSerializer):
    goal_count = serializers.IntegerField()

    class Meta(PlayerSerializer.Meta):
        fields = (*PlayerSerializer.Meta.fields, "goal_count")
