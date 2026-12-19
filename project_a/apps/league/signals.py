from django.contrib.auth.models import Group
from django.core.cache import cache
from django.db import transaction
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from .models import Match, SeasonEntry, Team
from .selectors import standings_cache_key
from .tasks import push_match_result


@receiver([post_save, post_delete], sender=Match)
@receiver([post_save, post_delete], sender=SeasonEntry)
def invalidate_standings(sender, instance, **kwargs) -> None:
    """A score or a team changed -> the cached table of that season is stale."""
    cache.delete(standings_cache_key(instance.season_id))


@receiver(post_save, sender=Match)
def send_finished_match(sender, instance: Match, **kwargs) -> None:
    if instance.is_finished:
        # on_commit: the worker must not start before the row is saved in the DB.
        transaction.on_commit(lambda: push_match_result.delay(instance.pk))


CAPTAINS_GROUP = "Captains"


@receiver([post_save, post_delete], sender=Team)
def sync_captains_group(sender, instance: Team, **kwargs) -> None:
    """Keep the "Captains" group equal to the users who captain at least one team.

    Team.captain is the source of truth; the group is what the admin and the profile
    show. When a league admin hands a team to a new captain, the old one leaves the
    group unless they still captain another team.
    """
    group, _ = Group.objects.get_or_create(name=CAPTAINS_GROUP)
    if kwargs.get("signal") is post_save:
        group.user_set.add(instance.captain)
    group.user_set.remove(*group.user_set.filter(captained_teams__isnull=True))
