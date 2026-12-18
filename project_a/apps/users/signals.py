from django.contrib.auth.models import Group
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils.translation import gettext_noop

from .models import User

PLAYERS_GROUP = "Players"

# Group names are data, but the profile page shows them; mark them for makemessages.
GROUP_NAMES = (gettext_noop("Players"), gettext_noop("Captains"), gettext_noop("Organizers"))


@receiver(post_save, sender=User)
def add_new_user_to_players(sender, instance: User, created: bool, **kwargs) -> None:
    """Every newly registered non-staff user joins the Players group."""
    if created and not instance.is_staff:
        group, _ = Group.objects.get_or_create(name=PLAYERS_GROUP)
        instance.groups.add(group)
