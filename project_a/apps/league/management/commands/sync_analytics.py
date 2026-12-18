from django.core.management.base import BaseCommand

from apps.league.models import Match
from apps.league.tasks import push_match_result


class Command(BaseCommand):
    help = "Queue every finished match for sending to the analytics service (ProjectB)."

    def handle(self, *args, **options) -> None:
        ids = list(Match.objects.filter(status=Match.Status.FINISHED).values_list("pk", flat=True))
        for match_id in ids:
            push_match_result.delay(match_id)
        self.stdout.write(self.style.SUCCESS(f"Queued {len(ids)} matches."))
