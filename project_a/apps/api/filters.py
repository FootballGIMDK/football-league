import django_filters
from django.db.models import Q, QuerySet

from apps.league.models import Match


class MatchFilter(django_filters.FilterSet):
    """?season=1&status=finished&round=3&team=forest-wolves&kickoff_after=2026-12-01"""

    team = django_filters.CharFilter(method="filter_team", label="Team slug")
    kickoff_after = django_filters.IsoDateTimeFilter(field_name="kickoff", lookup_expr="gte")
    kickoff_before = django_filters.IsoDateTimeFilter(field_name="kickoff", lookup_expr="lte")

    class Meta:
        model = Match
        fields = ("season", "status", "round")

    def filter_team(self, queryset: QuerySet[Match], name: str, value: str) -> QuerySet[Match]:
        return queryset.filter(Q(home_team__slug=value) | Q(away_team__slug=value))
