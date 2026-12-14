import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.db import IntegrityError

from .factories import UserFactory

pytestmark = pytest.mark.django_db


def test_custom_user_model_is_active():
    assert get_user_model()._meta.label == "users.User"


def test_str_returns_username():
    assert str(UserFactory(username="reader")) == "reader"


def test_email_must_be_unique():
    UserFactory(email="same@example.com")
    with pytest.raises(IntegrityError):
        UserFactory(email="same@example.com")


def test_password_is_hashed():
    user = UserFactory()
    assert user.check_password("pass12345")
    assert user.password != "pass12345"


def test_default_groups_exist():
    assert set(Group.objects.values_list("name", flat=True)) >= {"Customers", "Managers"}


def test_managers_can_change_books():
    managers = Group.objects.get(name="Managers")
    codenames = set(managers.permissions.values_list("codename", flat=True))
    assert {"add_book", "change_book", "delete_book", "change_category"} <= codenames


def test_new_customer_joins_customers_group():
    user = UserFactory()
    assert user.groups.filter(name="Customers").exists()


def test_new_staff_user_is_not_a_customer():
    user = UserFactory(is_staff=True)
    assert not user.groups.filter(name="Customers").exists()
