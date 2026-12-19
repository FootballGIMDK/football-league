"""Who may do what in the API, beyond the Django model permissions.

has_permission answers "may this user use this endpoint at all?",
has_object_permission answers "may this user touch *this* object?".
DRF calls the second one inside get_object(), so it only guards detail actions.
"""

from typing import Any

from rest_framework.permissions import BasePermission
from rest_framework.request import Request

from apps.league.models import Team
from apps.league.services import is_league_admin


class IsLeagueAdmin(BasePermission):
    """Only league admins (the Organizers group) and superusers."""

    def has_permission(self, request: Request, view: Any) -> bool:
        return bool(request.user.is_authenticated and is_league_admin(request.user))


class IsCaptainOrLeagueAdmin(BasePermission):
    """Captains act on their own teams only; league admins act on every team."""

    def has_permission(self, request: Request, view: Any) -> bool:
        user = request.user
        return bool(
            user.is_authenticated and (is_league_admin(user) or user.captained_teams.exists())  # type: ignore[union-attr]
        )

    def has_object_permission(self, request: Request, view: Any, obj: Any) -> bool:
        team: Team = obj if isinstance(obj, Team) else obj.team
        return team.captain_id == request.user.pk or is_league_admin(request.user)
