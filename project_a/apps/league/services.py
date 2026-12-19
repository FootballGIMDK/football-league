"""Business logic of the league. Views, admin and commands call these functions."""

from typing import TYPE_CHECKING

from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone
from django.utils.translation import gettext as _

from .models import Membership, Season, SeasonEntry, Team

if TYPE_CHECKING:
    from apps.users.models import User


def round_robin[T](teams: list[T]) -> list[list[tuple[T, T]]]:
    """Fixtures where every team meets every other team exactly once.

    Circle method: the first team stays in place and the others rotate one step
    each round. With an odd number of teams a ``None`` "bye" is added, and whoever
    is paired with it rests that round.
    Returns a list of rounds; each round is a list of (home, away) pairs.
    """
    slots: list[T | None] = list(teams)
    if len(slots) % 2:
        slots.append(None)
    n = len(slots)
    rounds: list[list[tuple[T, T]]] = []
    for round_index in range(n - 1):
        pairs = []
        for i in range(n // 2):
            home, away = slots[i], slots[n - 1 - i]
            if home is None or away is None:
                continue
            # Swap sides in alternate rounds so nobody always plays at home.
            pairs.append((away, home) if round_index % 2 else (home, away))
        rounds.append(pairs)
        slots = [slots[0], slots[-1], *slots[1:-1]]
    return rounds


# --- Roles: what a captain and a league admin may change. ---------------------------
# The views only check *who* is asking (apps/api/permissions.py); the rules of the
# league itself live here, so the admin, the API and the tests all share them.

LEAGUE_ADMINS_GROUP = "Organizers"


def is_league_admin(user: "User") -> bool:
    """A league admin runs the whole league: every team, every request, every payment."""
    return user.is_superuser or user.groups.filter(name=LEAGUE_ADMINS_GROUP).exists()


@transaction.atomic
def review_membership(
    membership: Membership, *, approve: bool, number: int | None = None
) -> Membership:
    """Accept or reject a request to join a team.

    On approval the player gets a shirt number: the one given, else the player's
    preferred number. A number already worn in this team is refused with a clear
    message, before the database constraint would fail.
    """
    # select_for_update: two admins clicking at once must not both "accept" the row.
    membership = Membership.objects.select_for_update().get(pk=membership.pk)
    if membership.status != Membership.Status.PENDING:
        raise ValidationError(_("This request has already been reviewed."))

    if not approve:
        membership.status = Membership.Status.REJECTED
        membership.save(update_fields=["status"])
        return membership

    if number is None:
        number = membership.number or membership.player.preferred_number
    if number is not None:
        taken = Membership.objects.filter(
            team=membership.team, number=number, status=Membership.Status.ACTIVE
        ).exists()
        if taken:
            message = _("%(number)s is already taken in this team.") % {"number": number}
            raise ValidationError({"number": message})
    membership.number = number
    membership.status = Membership.Status.ACTIVE
    membership.save(update_fields=["number", "status"])
    return membership


def register_team(team: Team, season: Season) -> SeasonEntry:
    """A captain enters the team for a season. The fee is unpaid until an admin confirms it."""
    if not season.is_active:
        raise ValidationError(_("Teams can only be entered for the active season."))
    if SeasonEntry.objects.filter(team=team, season=season).exists():
        raise ValidationError(_("This team is already entered for the season."))
    return SeasonEntry.objects.create(team=team, season=season)


def confirm_payment(entry: SeasonEntry) -> SeasonEntry:
    """A league admin marks the entry fee as received."""
    if entry.payment_status == SeasonEntry.PaymentStatus.PAID:
        raise ValidationError(_("The fee for this entry is already confirmed."))
    entry.payment_status = SeasonEntry.PaymentStatus.PAID
    entry.paid_at = timezone.now()
    entry.save(update_fields=["payment_status", "paid_at"])
    return entry
