from django.db import models


class MatchResult(models.Model):
    """A finished match as ProjectA reported it.

    `external_id` is the match id in ProjectA. It is unique, so a repeated
    delivery (Celery retry) updates the row instead of creating a duplicate:
    the endpoint is idempotent.
    """

    external_id = models.PositiveIntegerField(unique=True)
    season = models.CharField(max_length=100, db_index=True)
    home_team = models.CharField(max_length=100)
    away_team = models.CharField(max_length=100)
    home_score = models.PositiveSmallIntegerField()
    away_score = models.PositiveSmallIntegerField()
    played_at = models.DateTimeField()
    received_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-played_at"]

    def __str__(self) -> str:
        return f"{self.home_team} {self.home_score}:{self.away_score} {self.away_team}"

    @property
    def total_goals(self) -> int:
        return self.home_score + self.away_score
