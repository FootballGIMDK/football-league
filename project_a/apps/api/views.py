"""REST API v1.

Reading is open to everyone. Writing needs the Django model permission
(add/change/delete) — the "Organizers" group has them, see the
0002_create_groups migration. That is DjangoModelPermissionsOrAnonReadOnly.
"""

from django.db.models import Prefetch, QuerySet
from drf_spectacular.utils import extend_schema
from rest_framework import generics, permissions, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.league import selectors
from apps.league.models import Goal, Match, Membership, Season, Team
from apps.users.models import User

from . import serializers
from .filters import MatchFilter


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
