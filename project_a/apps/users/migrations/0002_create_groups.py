"""Create default groups: Customers (no admin rights) and Managers (manage the catalog)."""

from django.contrib.auth.management import create_permissions
from django.db import migrations

MANAGER_PERMISSIONS = [
    ("catalog", "add_book"),
    ("catalog", "change_book"),
    ("catalog", "delete_book"),
    ("catalog", "view_book"),
    ("catalog", "add_category"),
    ("catalog", "change_category"),
    ("catalog", "delete_category"),
    ("catalog", "view_category"),
]


def create_groups(apps, schema_editor):
    # Permissions are normally created after all migrations; make sure they exist now.
    for app_config in apps.get_app_configs():
        app_config.models_module = True
        create_permissions(app_config, apps=apps, verbosity=0)
        app_config.models_module = None

    Group = apps.get_model("auth", "Group")
    Permission = apps.get_model("auth", "Permission")

    Group.objects.get_or_create(name="Customers")
    managers, _ = Group.objects.get_or_create(name="Managers")
    for app_label, codename in MANAGER_PERMISSIONS:
        managers.permissions.add(
            Permission.objects.get(content_type__app_label=app_label, codename=codename)
        )


def remove_groups(apps, schema_editor):
    Group = apps.get_model("auth", "Group")
    Group.objects.filter(name__in=["Customers", "Managers"]).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("users", "0001_initial"),
        ("catalog", "0001_initial"),
        ("auth", "0012_alter_user_first_name_max_length"),
        ("contenttypes", "0002_remove_content_type_name"),
    ]

    operations = [migrations.RunPython(create_groups, remove_groups)]
