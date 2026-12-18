from django.apps import AppConfig


class LeagueConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.league"
    verbose_name = "League"

    def ready(self) -> None:
        from . import signals  # noqa: F401
