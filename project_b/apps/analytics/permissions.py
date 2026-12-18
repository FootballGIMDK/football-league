import hmac
from typing import Any

from django.conf import settings
from rest_framework.permissions import SAFE_METHODS, BasePermission
from rest_framework.request import Request


class HasServiceTokenOrReadOnly(BasePermission):
    """Reading is public; writing only for ProjectA with the shared token."""

    message = "Missing or invalid X-Service-Token."

    def has_permission(self, request: Request, view: Any) -> bool:
        if request.method in SAFE_METHODS:
            return True
        token = request.headers.get("X-Service-Token", "")
        # compare_digest: constant-time comparison, no timing attack on the secret.
        return hmac.compare_digest(token, settings.SERVICE_TOKEN)
