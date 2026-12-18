import pytest
from django.urls import reverse

from apps.users.models import User

pytestmark = pytest.mark.django_db


def test_register_logs_in_and_adds_to_players(client):
    response = client.post(
        reverse("users:register"),
        {
            "username": "newbie",
            "email": "newbie@example.com",
            "password1": "Str0ng-pass-123",
            "password2": "Str0ng-pass-123",
            "position": "FW",
        },
    )
    assert response.status_code == 302
    user = User.objects.get(username="newbie")
    assert user.groups.filter(name="Players").exists()
    assert client.get(reverse("users:profile")).context["user"] == user


def test_profile_requires_login(client):
    response = client.get(reverse("users:profile"))
    assert response.status_code == 302
    assert reverse("login") in response.url


def test_profile_update(client, user):
    client.force_login(user)
    response = client.post(
        reverse("users:profile"),
        {"first_name": "Andrii", "last_name": "Shev", "email": user.email, "position": "FW"},
    )
    assert response.status_code == 302
    user.refresh_from_db()
    assert user.first_name == "Andrii"
