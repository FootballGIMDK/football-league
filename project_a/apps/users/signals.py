from django.contrib.auth.models import Group
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import User


@receiver(post_save, sender=User)
def add_new_user_to_customers(sender, instance: User, created: bool, **kwargs) -> None:
    """Every newly registered non-staff user joins the Customers group."""
    if created and not instance.is_staff:
        group, _ = Group.objects.get_or_create(name="Customers")
        instance.groups.add(group)
