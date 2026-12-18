import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.db import IntegrityError

from .factories import UserFactory

pytestmark = pytest.mark.django_db


def test_custom_user_model_is_active():
    assert get_user_model()._meta.label == "users.User"


def test_str_returns_full_name_or_username():
    assert str(UserFactory(username="striker")) == "striker"
    assert str(UserFactory(first_name="Andrii", last_name="Shevchuk")) == "Andrii Shevchuk"


def test_email_must_be_unique():
    UserFactory(email="same@example.com")
    with pytest.raises(IntegrityError):
        UserFactory(email="same@example.com")


def test_password_is_hashed():
    user = UserFactory()
    assert user.check_password("pass12345")
    assert user.password != "pass12345"


def test_league_roles_exist():
    assert set(Group.objects.values_list("name", flat=True)) >= {
        "Players",
        "Captains",
        "Organizers",
    }


def test_organizers_can_manage_matches():
    organizers = Group.objects.get(name="Organizers")
    codenames = set(organizers.permissions.values_list("codename", flat=True))
    assert {
        "add_match",
        "change_match",
        "change_goal",
        "change_membership",
        "view_user",
    } <= codenames


def test_players_have_no_admin_permissions():
    assert not Group.objects.get(name="Players").permissions.exists()


def test_new_user_joins_players_group():
    user = UserFactory()
    assert user.groups.filter(name="Players").exists()


def test_new_staff_user_is_not_a_player():
    user = UserFactory(is_staff=True)
    assert not user.groups.filter(name="Players").exists()
