import pytest
from django.urls import reverse

from .factories import BookFactory, CategoryFactory

pytestmark = pytest.mark.django_db


def test_book_list_shows_only_available_books(client):
    visible = BookFactory(title="Visible book")
    BookFactory(title="Hidden book", stock=0)

    response = client.get(reverse("catalog:book-list"))

    assert response.status_code == 200
    assert list(response.context["books"]) == [visible]


def test_book_list_search(client):
    BookFactory(title="Python Crash Course")
    BookFactory(title="Cooking")

    response = client.get(reverse("catalog:book-list"), {"q": "python"})

    assert [b.title for b in response.context["books"]] == ["Python Crash Course"]


def test_book_list_filters_by_category(client):
    poetry = CategoryFactory(slug="poetry")
    in_poetry = BookFactory(category=poetry)
    BookFactory()

    response = client.get(reverse("catalog:book-list"), {"category": "poetry"})

    assert list(response.context["books"]) == [in_poetry]


def test_book_list_is_paginated_by_20(client):
    BookFactory.create_batch(25)

    response = client.get(reverse("catalog:book-list"))

    assert response.context["is_paginated"]
    assert len(response.context["books"]) == 20


def test_book_detail(client):
    book = BookFactory(title="Кобзар")

    response = client.get(book.get_absolute_url())

    assert response.status_code == 200
    assert "Кобзар" in response.content.decode()


def test_book_detail_of_unavailable_book_is_404(client):
    book = BookFactory(is_active=False)

    response = client.get(book.get_absolute_url())

    assert response.status_code == 404


def test_english_version_is_served_under_en_prefix(client):
    response = client.get("/en/")
    assert response.status_code == 200
    assert response.context["LANGUAGE_CODE"] == "en"
