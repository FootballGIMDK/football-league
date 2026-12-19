from unittest.mock import patch

import pytest
from django.urls import reverse
from rest_framework.test import APIClient

from apps.users.models import User
from apps.users.tests.factories import UserFactory

pytestmark = pytest.mark.django_db

URL = "apps.api.google_auth.verify_google_token"
CLAIMS = {
    "email": "Fan@Gmail.com",
    "email_verified": True,
    "given_name": "Ivan",
    "family_name": "Fan",
}


@pytest.fixture
def api(settings):
    settings.GOOGLE_CLIENT_ID = "test-client.apps.googleusercontent.com"
    return APIClient()


def test_new_google_user_is_created_and_gets_jwt(api):
    with patch(URL, return_value=CLAIMS):
        response = api.post(reverse("api:google_login"), {"credential": "token"})
    assert response.status_code == 201
    assert response.data["created"] is True and response.data["access"]
    user = User.objects.get(email="fan@gmail.com")
    assert user.username == "fan" and user.first_name == "Ivan"
    assert not user.has_usable_password()
    assert user.groups.filter(name="Players").exists()

    me = APIClient()
    me.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")
    assert me.get(reverse("api:me")).data["email"] == "fan@gmail.com"


def test_existing_user_is_matched_by_email(api):
    existing = UserFactory(email="fan@gmail.com")
    with patch(URL, return_value=CLAIMS):
        response = api.post(reverse("api:google_login"), {"credential": "token"})
    assert response.status_code == 200 and response.data["created"] is False
    assert User.objects.filter(email__iexact="fan@gmail.com").count() == 1
    assert existing.pk == User.objects.get(email__iexact="fan@gmail.com").pk


def test_invalid_token_is_rejected(api):
    with patch(URL, side_effect=ValueError("bad signature")):
        response = api.post(reverse("api:google_login"), {"credential": "forged"})
    assert response.status_code == 400


def test_unverified_email_is_rejected(api):
    with patch(URL, return_value={**CLAIMS, "email_verified": False}):
        response = api.post(reverse("api:google_login"), {"credential": "token"})
    assert response.status_code == 400


def test_google_login_disabled_without_client_id(settings):
    settings.GOOGLE_CLIENT_ID = ""
    response = APIClient().post(reverse("api:google_login"), {"credential": "token"})
    assert response.status_code == 503


def test_auth_config_exposes_client_id(api):
    response = api.get(reverse("api:auth_config"))
    assert response.data == {
        "google_client_id": "test-client.apps.googleusercontent.com",
        # No PUBLIC_BACKEND_URL in tests: the address comes from the request.
        "backend_url": "http://testserver",
    }
