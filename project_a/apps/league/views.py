"""Public pages of the league: standings, fixtures, teams, matches."""

from itertools import groupby
from typing import Any

from django.core.cache import cache
from django.db.models import Prefetch, QuerySet
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.views.generic import DetailView, ListView, TemplateView

from . import analytics_client, selectors
from .models import Match, Membership, Season, Team


class SeasonMixin:
    """Adds `self.season`: the one from ?season=<id> or the active one."""

    def get_season(self) -> Season | None:
        season_id = self.request.GET.get("season")  # type: ignore[attr-defined]
        if season_id and season_id.isdigit():
            return get_object_or_404(Season, pk=season_id)
        return selectors.get_active_season()


class HomeView(SeasonMixin, TemplateView):
    template_name = "league/home.html"

    def get_context_data(self, **kwargs: Any) -> dict[str, Any]:
        context = super().get_context_data(**kwargs)
        season = self.get_season()
        context["season"] = season
        context["seasons"] = Season.objects.all()
        if season:
            matches = selectors.matches_for_season(season)
            now = timezone.now()
            context["standings"] = selectors.get_standings(season)
            context["upcoming"] = matches.filter(status=Match.Status.SCHEDULED, kickoff__gte=now)[
                :4
            ]
            context["results"] = matches.filter(status=Match.Status.FINISHED).order_by("-kickoff")[
                :4
            ]
            context["top_scorers"] = selectors.get_top_scorers(season, limit=5)
        return context


class FixtureListView(SeasonMixin, TemplateView):
    template_name = "league/fixtures.html"

    def get_context_data(self, **kwargs: Any) -> dict[str, Any]:
        context = super().get_context_data(**kwargs)
        season = self.get_season()
        context["season"] = season
        context["seasons"] = Season.objects.all()
        if season:
            matches = selectors.matches_for_season(season).order_by("round", "kickoff")
            context["rounds"] = [
                (number, list(group)) for number, group in groupby(matches, key=lambda m: m.round)
            ]
        return context


class TeamListView(ListView):
    model = Team
    template_name = "league/team_list.html"
    context_object_name = "teams"

    def get_queryset(self) -> QuerySet[Team]:
        return Team.objects.select_related("captain")


class TeamDetailView(DetailView):
    model = Team
    template_name = "league/team_detail.html"
    context_object_name = "team"

    def get_queryset(self) -> QuerySet[Team]:
        active = Membership.objects.filter(status=Membership.Status.ACTIVE).select_related("player")
        # prefetch_related: one extra query for all players instead of one per player.
        return Team.objects.select_related("captain").prefetch_related(
            Prefetch("memberships", queryset=active, to_attr="active_memberships")
        )

    def get_context_data(self, **kwargs: Any) -> dict[str, Any]:
        context = super().get_context_data(**kwargs)
        context["matches"] = selectors.team_matches(self.object)
        return context


class MatchDetailView(DetailView):
    model = Match
    template_name = "league/match_detail.html"
    context_object_name = "match"

    def get_queryset(self) -> QuerySet[Match]:
        return Match.objects.select_related("home_team", "away_team", "season")

    def get_context_data(self, **kwargs: Any) -> dict[str, Any]:
        context = super().get_context_data(**kwargs)
        context["goals"] = selectors.get_match_goals(self.object)
        return context


class TopScorersView(SeasonMixin, TemplateView):
    template_name = "league/top_scorers.html"

    def get_context_data(self, **kwargs: Any) -> dict[str, Any]:
        context = super().get_context_data(**kwargs)
        season = self.get_season()
        context["season"] = season
        context["seasons"] = Season.objects.all()
        if season:
            context["scorers"] = selectors.get_top_scorers(season, limit=20)
        return context


class AnalyticsView(SeasonMixin, TemplateView):
    """Statistics from ProjectB. If the service is down the page still opens."""

    template_name = "league/analytics.html"

    def get_context_data(self, **kwargs: Any) -> dict[str, Any]:
        context = super().get_context_data(**kwargs)
        season = self.get_season()
        context["season"] = season
        context["seasons"] = Season.objects.all()
        if season:
            key = f"analytics:{season.pk}"
            data = cache.get(key)
            if data is None:
                try:
                    data = {
                        "summary": analytics_client.get_summary(season.name),
                        "teams": analytics_client.get_team_stats(season.name),
                    }
                    cache.set(key, data, timeout=60)
                except analytics_client.AnalyticsError:
                    data = None
            context["analytics"] = data
        return context
