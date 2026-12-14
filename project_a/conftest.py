import pytest
from apps.catalog.tests.factories import BookFactory, CategoryFactory
from apps.users.tests.factories import UserFactory


@pytest.fixture
def user(db):
    return UserFactory()


@pytest.fixture
def category(db):
    return CategoryFactory()


@pytest.fixture
def book(db):
    return BookFactory()
