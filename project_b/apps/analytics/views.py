import logging
from typing import Any

from django.db import transaction
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from . import stats
from .models import MatchResult
from .serializers import MatchResultSerializer
from .tasks import rebuild_summary

logger = logging.getLogger(__name__)

SEASON_PARAM = OpenApiParameter("season", str, description="Season name")


class ResultListCreateView(generics.ListCreateAPIView):
    """GET: received results. POST: upsert one result (idempotent by external_id)."""

    queryset = MatchResult.objects.all()
    serializer_class = MatchResultSerializer

    def create(self, request: Request, *args: Any, **kwargs: Any) -> Response:
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        result, created = MatchResult.objects.update_or_create(
            external_id=data["external_id"], defaults=data
        )
        logger.info("Result %s %s", result.external_id, "created" if created else "updated")
        # Run the task only after the transaction commits, so the worker sees the row.
        transaction.on_commit(lambda: rebuild_summary.delay(result.season))
        return Response(
            self.get_serializer(result).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class SummaryView(APIView):
    @extend_schema(parameters=[SEASON_PARAM], responses=dict)
    def get(self, request: Request) -> Response:
        return Response(stats.get_summary(request.query_params.get("season")))


class TeamStatsView(APIView):
    @extend_schema(parameters=[SEASON_PARAM], responses=dict)
    def get(self, request: Request) -> Response:
        return Response(stats.team_stats(request.query_params.get("season")))
