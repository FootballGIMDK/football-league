"""Create the league roles as groups.

Players and Captains act on the public site, so they get no admin permissions:
what they may do is checked in the code (lessons 3 and 7).
Organizers run the league in the admin (they also need is_staff=True).
"""

from django.contrib.auth.management import create_permissions
from django.db import migrations

ROLES = ["Players", "Captains", "Organizers"]
LEAGUE_MODELS = ["season", "team", "membership", "seasonentry", "match", "goal"]
ACTIONS = ["add", "change", "delete", "view"]


def create_groups(apps, schema_editor):
    # Django creates permissions only after ALL migrations have run (post_migrate signal).
    # We need them right now, so we create them by hand.
    for app_config in apps.get_app_configs():
        app_config.models_module = True
        create_permissions(app_config, apps=apps, verbosity=0)
        app_config.models_module = None

    Group = apps.get_model("auth", "Group")
    Permission = apps.get_model("auth", "Permission")

    for name in ROLES:
        Group.objects.get_or_create(name=name)

    organizers = Group.objects.get(name="Organizers")
    codenames = [f"{action}_{model}" for model in LEAGUE_MODELS for action in ACTIONS]
    organizers.permissions.set(
        Permission.objects.filter(content_type__app_label="league", codename__in=codenames)
    )
    # Organizers must be able to look up players when adding goals and memberships.
    organizers.permissions.add(
        Permission.objects.get(content_type__app_label="users", codename="view_user")
    )


def remove_groups(apps, schema_editor):
    Group = apps.get_model("auth", "Group")
    Group.objects.filter(name__in=ROLES).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("league", "0001_initial"),
        ("users", "0001_initial"),
        ("auth", "0012_alter_user_first_name_max_length"),
        ("contenttypes", "0002_remove_content_type_name"),
    ]

    operations = [migrations.RunPython(create_groups, remove_groups)]
