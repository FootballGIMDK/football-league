"""Sign in with Google for API clients (the React SPA).

Flow:
1. The SPA shows the Google button (Google Identity Services) and gets an ID token,
   a JWT signed by Google that says "this is user@gmail.com".
2. The SPA sends it here: POST /api/v1/auth/google/ {"credential": "<id token>"}.
3. We verify the signature, the audience (our client ID) and that the email is verified,
   find or create the user by email and answer with our own JWT pair,
   exactly like /auth/token/ does after a username + password.
"""

from typing import Any

from django.conf import settings
from django.db import transaction
from django.utils.translation import gettext as _
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from rest_framework import permissions, serializers, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from apps.users.models import User


def verify_google_token(credential: str) -> dict[str, Any]:
    """Return the token's claims or raise ValueError if it is forged, expired or not ours."""
    return id_token.verify_oauth2_token(
        credential, google_requests.Request(), settings.GOOGLE_CLIENT_ID
    )


def unique_username(email: str) -> str:
    base = email.split("@")[0][:140] or "player"
    username, n = base, 1
    while User.objects.filter(username=username).exists():
        n += 1
        username = f"{base}{n}"
    return username


@transaction.atomic
def get_or_create_google_user(claims: dict[str, Any]) -> tuple[User, bool]:
    email = claims["email"].lower()
    user = User.objects.filter(email__iexact=email).first()
    if user:
        return user, False
    user = User(
        username=unique_username(email),
        email=email,
        first_name=claims.get("given_name", "")[:150],
        last_name=claims.get("family_name", "")[:150],
    )
    user.set_unusable_password()  # this account signs in only through Google
    user.save()
    return user, True


class GoogleLoginSerializer(serializers.Serializer):
    credential = serializers.CharField()


class GoogleLoginView(APIView):
    permission_classes = (permissions.AllowAny,)
    serializer_class = GoogleLoginSerializer

    def post(self, request: Request) -> Response:
        if not settings.GOOGLE_CLIENT_ID:
            return Response(
                {"detail": _("Google sign-in is not configured.")},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        serializer = GoogleLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            claims = verify_google_token(serializer.validated_data["credential"])
        except ValueError:
            return Response(
                {"detail": _("Invalid Google token.")}, status=status.HTTP_400_BAD_REQUEST
            )
        if not claims.get("email") or not claims.get("email_verified"):
            return Response(
                {"detail": _("Google account email is not verified.")},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user, created = get_or_create_google_user(claims)
        if not user.is_active:
            return Response({"detail": _("Account is disabled.")}, status=status.HTTP_403_FORBIDDEN)
        refresh = RefreshToken.for_user(user)
        return Response(
            {"access": str(refresh.access_token), "refresh": str(refresh), "created": created},
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class AuthConfigView(APIView):
    """Public settings the SPA needs at runtime (so one build works everywhere)."""

    permission_classes = (permissions.AllowAny,)

    def get(self, request: Request) -> Response:
        # Where Django itself lives (admin, API docs). The SPA may be served from another
        # domain (Vercel), so links to the backend must be absolute.
        backend_url = settings.PUBLIC_BACKEND_URL or request.build_absolute_uri("/").rstrip("/")
        return Response({"google_client_id": settings.GOOGLE_CLIENT_ID, "backend_url": backend_url})
