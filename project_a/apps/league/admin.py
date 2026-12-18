from django.contrib import admin
from django.db.models import Count, Q, QuerySet
from django.http import HttpRequest
from django.utils.translation import gettext_lazy as _

from .models import Goal, Match, Membership, Season, SeasonEntry, Team


class SeasonEntryInline(admin.TabularInline):
    model = SeasonEntry
    extra = 0
    autocomplete_fields = ["team"]
    fields = ("team", "payment_status", "paid_at")


@admin.register(Season)
class SeasonAdmin(admin.ModelAdmin):
    list_display = ("name", "start_date", "end_date", "entry_fee", "is_active")
    list_editable = ("is_active",)
    search_fields = ("name",)
    inlines = [SeasonEntryInline]


class MembershipInline(admin.TabularInline):
    model = Membership
    extra = 0
    autocomplete_fields = ["player"]
    fields = ("player", "number", "status")


@admin.register(Team)
class TeamAdmin(admin.ModelAdmin):
    list_display = ("name", "captain", "active_players")
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}
    autocomplete_fields = ["captain"]
    list_select_related = ("captain",)
    inlines = [MembershipInline]

    def get_queryset(self, request: HttpRequest) -> QuerySet[Team]:
        # One query with COUNT instead of a query per row (N+1).
        return (
            super()
            .get_queryset(request)
            .annotate(
                active_count=Count(
                    "memberships", filter=Q(memberships__status=Membership.Status.ACTIVE)
                )
            )
        )

    @admin.display(description=_("active players"), ordering="active_count")
    def active_players(self, obj: Team) -> int:
        return obj.active_count


@admin.register(Membership)
class MembershipAdmin(admin.ModelAdmin):
    list_display = ("player", "team", "number", "status", "joined_at")
    list_filter = ("status", "team")
    list_editable = ("status",)
    search_fields = ("player__username", "player__last_name", "team__name")
    autocomplete_fields = ["player", "team"]
    list_select_related = ("player", "team")
    actions = ["approve"]

    @admin.action(description=_("Approve selected requests"))
    def approve(self, request: HttpRequest, queryset: QuerySet[Membership]) -> None:
        updated = queryset.filter(status=Membership.Status.PENDING).update(
            status=Membership.Status.ACTIVE
        )
        self.message_user(request, _("Approved: %(count)d") % {"count": updated})


class GoalInline(admin.TabularInline):
    model = Goal
    extra = 0
    autocomplete_fields = ["scorer"]
    fields = ("minute", "team", "scorer")


@admin.register(Match)
class MatchAdmin(admin.ModelAdmin):
    list_display = ("__str__", "season", "round", "kickoff", "score", "status")
    list_filter = ("season", "status", "round")
    search_fields = ("home_team__name", "away_team__name")
    date_hierarchy = "kickoff"
    autocomplete_fields = ["season", "home_team", "away_team"]
    list_select_related = ("season", "home_team", "away_team")
    inlines = [GoalInline]

    @admin.display(description=_("score"))
    def score(self, obj: Match) -> str:
        if obj.home_score is None or obj.away_score is None:
            return "—"
        return f"{obj.home_score}:{obj.away_score}"
