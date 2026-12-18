"""API error handling."""

from typing import Any

from django.http import Http404
from rest_framework import exceptions
from rest_framework.response import Response
from rest_framework.views import exception_handler


def api_exception_handler(exc: Exception, context: dict[str, Any]) -> Response | None:
    """DRF's handler, but every 404 says just "Not found." in the client's language.

    get_object_or_404 raises Http404("No Team matches the given query."): that text is
    English-only and exposes model names, so it is replaced with DRF's translated NotFound.
    """
    if isinstance(exc, Http404):
        exc = exceptions.NotFound()
    return exception_handler(exc, context)
