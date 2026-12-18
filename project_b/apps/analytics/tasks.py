import logging

from celery import shared_task
from django.core.cache import cache

from .stats import SUMMARY_KEY, compute_summary

logger = logging.getLogger(__name__)


@shared_task
def rebuild_summary(season: str) -> None:
    """Recompute cached summaries after a new result (cache invalidation)."""
    for key_season in (season, None):
        key = SUMMARY_KEY.format(season=key_season or "all")
        cache.set(key, compute_summary(key_season), timeout=60 * 60)
    logger.info("Analytics summary rebuilt for season %s", season)
