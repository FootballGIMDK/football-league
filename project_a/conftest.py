import pytest
from apps.users.tests.factories import UserFactory


@pytest.fixture
def user(db):
    return UserFactory()


@pytest.fixture(autouse=True)
def clear_cache():
    """Every test starts with an empty cache (the standings are cached)."""
    from django.core.cache import cache

    cache.clear()
