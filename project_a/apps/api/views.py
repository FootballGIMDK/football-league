"""REST API v1.

Reading is open to everyone. Writing needs the Django model permission
(add/change/delete) — the "Organizers" group has them, see the
0002_create_groups migration. That is DjangoModelPermissionsOrAnonReadOnly.
"""

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Prefetch, QuerySet
from django.utils.translation import gettext as _
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics, mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.league import selectors, services
from apps.league.models import Goal, Match, Membership, Season, SeasonEntry, Team
from apps.users.models import User

from . import serializers
from .filters import MatchFilter
from .permissions import IsCaptainOrLeagueAdmin, IsLeagueAdmin


def as_api_error(exc: DjangoValidationError) -> ValidationError:
    """A rule broken in services.py becomes a 400 response with the same message."""
    detail = exc.message_dict if hasattr(exc, "error_dict") else exc.messages
    return ValidationError(detail)


class RegisterView(generics.CreateAPIView):
    serializer_class = serializers.RegisterSerializer
    permission_classes = (permissions.AllowAny,)


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = serializers.ProfileSerializer
    permission_classes = (permissions.IsAuthenticated,)
    http_method_names = ("get", "patch")

    def get_object(self) -> User:
        return self.request.user  # type: ignore[return-value]


class MyMembershipsView(generics.ListCreateAPIView):
    """GET: my teams and requests. POST {"team": id}: apply to join a team (status pending)."""

    serializer_class = serializers.MyMembershipSerializer
    permission_classes = (permissions.IsAuthenticated,)
    pagination_class = None

    def get_queryset(self) -> QuerySet[Membership]:
        return Membership.objects.filter(player=self.request.user).select_related("team")

    def perform_create(self, serializer: serializers.MyMembershipSerializer) -> None:
        serializer.save(player=self.request.user, status=Membership.Status.PENDING)


class SeasonViewSet(viewsets.ModelViewSet):
    queryset = Season.objects.all()
    serializer_class = serializers.SeasonSerializer

    @extend_schema(responses=serializers.StandingRowSerializer(many=True))
    @action(detail=True)
    def standings(self, request: Request, pk: str | None = None) -> Response:
        rows = selectors.get_standings(self.get_object())
        return Response(serializers.StandingRowSerializer(rows, many=True).data)

    @extend_schema(responses=serializers.ScorerSerializer(many=True))
    @action(detail=True, url_path="top-scorers")
    def top_scorers(self, request: Request, pk: str | None = None) -> Response:
        scorers = selectors.get_top_scorers(self.get_object())
        return Response(serializers.ScorerSerializer(scorers, many=True).data)


class TeamViewSet(viewsets.ModelViewSet):
    serializer_class = serializers.TeamSerializer
    lookup_field = "slug"
    search_fields = ("name",)
    ordering_fields = ("name", "created_at")

    def get_queryset(self) -> QuerySet[Team]:
        return Team.objects.select_related("captain")

    @extend_schema(responses=serializers.MembershipSerializer(many=True))
    @action(detail=True)
    def players(self, request: Request, slug: str | None = None) -> Response:
        team = self.get_object()
        memberships = team.memberships.filter(status=Membership.Status.ACTIVE).select_related(
            "player"
        )
        return Response(serializers.MembershipSerializer(memberships, many=True).data)


class MatchViewSet(viewsets.ModelViewSet):
    serializer_class = serializers.MatchSerializer
    filterset_class = MatchFilter
    ordering_fields = ("kickoff", "round")

    def get_queryset(self) -> QuerySet[Match]:
        return Match.objects.select_related("home_team", "away_team").prefetch_related(
            Prefetch("goals", queryset=Goal.objects.select_related("scorer"))
        )


class GoalViewSet(viewsets.ModelViewSet):
    serializer_class = serializers.GoalSerializer
    filterset_fields = ("match", "team", "scorer")

    def get_queryset(self) -> QuerySet[Goal]:
        return Goal.objects.select_related("match", "team", "scorer")


class ApplicationViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    """Requests to join a team: a captain sees their teams', a league admin sees all.

    GET ?status=pending (default) | active | rejected | all.
    POST /<id>/approve/ {"number": 7} and POST /<id>/reject/.
    """

    serializer_class = serializers.ApplicationSerializer
    permission_classes = (IsCaptainOrLeagueAdmin,)
    pagination_class = None

    def get_queryset(self) -> QuerySet[Membership]:
        queryset = Membership.objects.select_related("player", "team").order_by("joined_at")
        user = self.request.user
        if not services.is_league_admin(user):  # type: ignore[arg-type]
            # Another team's request is simply not found (404), not "forbidden".
            queryset = queryset.filter(team__captain=user)
        wanted = self.request.query_params.get("status", Membership.Status.PENDING)
        if wanted != "all":
            queryset = queryset.filter(status=wanted)
        return queryset

    def _review(self, approve: bool, number: int | None = None) -> Response:
        membership = self.get_object()  # also runs has_object_permission
        try:
            membership = services.review_membership(membership, approve=approve, number=number)
        except DjangoValidationError as exc:
            raise as_api_error(exc) from exc
        return Response(self.get_serializer(membership).data)

    @extend_schema(
        parameters=[OpenApiParameter("status", str, description="pending, active, rejected or all")]
    )
    def list(self, request: Request, *args, **kwargs) -> Response:
        return super().list(request, *args, **kwargs)

    @extend_schema(
        request=serializers.ReviewSerializer, responses=serializers.ApplicationSerializer
    )
    @action(detail=True, methods=["post"])
    def approve(self, request: Request, pk: str | None = None) -> Response:
        body = serializers.ReviewSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        return self._review(approve=True, number=body.validated_data.get("number"))

    @extend_schema(request=None, responses=serializers.ApplicationSerializer)
    @action(detail=True, methods=["post"])
    def reject(self, request: Request, pk: str | None = None) -> Response:
        return self._review(approve=False)


class SeasonEntryViewSet(mixins.ListModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    """Teams entered for a season and their entry fees.

    A captain enters their own team for the active season (POST {"team": id});
    a league admin sees every entry and confirms payments.
    """

    serializer_class = serializers.SeasonEntrySerializer
    permission_classes = (IsCaptainOrLeagueAdmin,)
    pagination_class = None

    def get_permissions(self):
        if self.action == "confirm_payment":
            return [IsLeagueAdmin()]
        return super().get_permissions()

    def get_queryset(self) -> QuerySet[SeasonEntry]:
        queryset = SeasonEntry.objects.select_related("team", "season").order_by(
            "-season__start_date", "team__name"
        )
        if not services.is_league_admin(self.request.user):  # type: ignore[arg-type]
            queryset = queryset.filter(team__captain=self.request.user)
        return queryset

    def create(self, request: Request, *args, **kwargs) -> Response:
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        team: Team = serializer.validated_data["team"]
        # A captain may enter only their own team: the same object check as for requests.
        self.check_object_permissions(request, team)
        season = Season.objects.filter(is_active=True).first()
        if season is None:
            raise ValidationError(_("There is no active season."))
        try:
            entry = services.register_team(team, season)
        except DjangoValidationError as exc:
            raise as_api_error(exc) from exc
        return Response(self.get_serializer(entry).data, status=status.HTTP_201_CREATED)

    @extend_schema(request=None, responses=serializers.SeasonEntrySerializer)
    @action(detail=True, methods=["post"], url_path="confirm-payment")
    def confirm_payment(self, request: Request, pk: str | None = None) -> Response:
        entry = self.get_object()
        try:
            entry = services.confirm_payment(entry)
        except DjangoValidationError as exc:
            raise as_api_error(exc) from exc
        return Response(self.get_serializer(entry).data)
