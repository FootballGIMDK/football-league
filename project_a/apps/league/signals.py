from django.core.cache import cache
from django.db import transaction
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from .models import Match, SeasonEntry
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
