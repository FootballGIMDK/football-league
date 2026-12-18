from django.contrib.auth.models import AbstractUser
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils.translation import gettext_lazy as _


class User(AbstractUser):
    """Custom user: login stays by username, email is required and unique.

    Every registered user is a player, so football fields live right here
    instead of a separate Profile model (one table, no extra JOIN).
    """

    class Position(models.TextChoices):
        GOALKEEPER = "GK", _("Goalkeeper")
        DEFENDER = "DF", _("Defender")
        MIDFIELDER = "MF", _("Midfielder")
        FORWARD = "FW", _("Forward")

    email = models.EmailField(
        _("email address"),
        unique=True,
        error_messages={"unique": _("A player with this email already exists.")},
    )
    phone = models.CharField(_("phone"), max_length=20, blank=True)
    position = models.CharField(_("position"), max_length=2, choices=Position.choices, blank=True)
    preferred_number = models.PositiveSmallIntegerField(
        _("preferred number"),
        null=True,
        blank=True,
        validators=[MinValueValidator(1), MaxValueValidator(99)],
    )
    photo = models.ImageField(_("photo"), upload_to="players/", blank=True)

    class Meta:
        verbose_name = _("user")
        verbose_name_plural = _("users")

    def __str__(self) -> str:
        full_name = self.get_full_name()
        return full_name or self.username


def clean_unique_email(email: str, user: User | None = None) -> str:
    """Normalize an email and check it is not taken, ignoring letter case.

    The DB `unique=True` compares exact strings, so "Ivan@x.com" and "ivan@x.com"
    would both pass. The site form and the API both call this one function.
    """
    email = email.strip().lower()
    taken = User.objects.filter(email__iexact=email)
    if user is not None and user.pk:
        taken = taken.exclude(pk=user.pk)
    if taken.exists():
        raise ValidationError(User._meta.get_field("email").error_messages["unique"], code="unique")
    return email
