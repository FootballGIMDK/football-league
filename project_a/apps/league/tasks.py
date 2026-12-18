import logging

from celery import shared_task

from .analytics_client import AnalyticsUnavailable, send_result
from .models import Match

logger = logging.getLogger(__name__)


@shared_task(
    autoretry_for=(AnalyticsUnavailable,),
    retry_backoff=True,  # 1s, 2s, 4s, ... between attempts (with jitter)
    retry_backoff_max=300,
    retry_kwargs={"max_retries": 8},
)
def push_match_result(match_id: int) -> None:
    """Send a finished match to ProjectB.

    The task gets an id, not a Match object: it reads fresh data from the DB.
    It is idempotent — ProjectB upserts by match id, so a retry is harmless.
    """
    match = Match.objects.select_related("season", "home_team", "away_team").get(pk=match_id)
    if not match.is_finished:
        return
    send_result(match)
    logger.info("Match %s sent to analytics", match_id)
