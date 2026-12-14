from decimal import Decimal

import pytest
from django.core.exceptions import ValidationError
from django.db.models import ProtectedError

from apps.catalog.models import Book, categories_with_book_count

from .factories import BookFactory, CategoryFactory

pytestmark = pytest.mark.django_db


def test_category_str():
    assert str(CategoryFactory(name="Фентезі")) == "Фентезі"


def test_book_str_contains_title_and_author():
    book = BookFactory(title="Кобзар", author="Тарас Шевченко")
    assert str(book) == "Кобзар — Тарас Шевченко"


def test_book_absolute_url():
    book = BookFactory()
    assert book.get_absolute_url().endswith(f"/books/{book.pk}/")


def test_in_stock():
    assert BookFactory(stock=1).in_stock
    assert not BookFactory(stock=0).in_stock


def test_negative_price_is_invalid():
    book = BookFactory.build(price=Decimal("-1.00"), category=CategoryFactory())
    with pytest.raises(ValidationError):
        book.full_clean()


def test_available_excludes_inactive_and_out_of_stock():
    visible = BookFactory()
    BookFactory(stock=0)
    BookFactory(is_active=False)
    assert list(Book.objects.available()) == [visible]


def test_search_matches_title_author_and_description():
    by_title = BookFactory(title="Тіні забутих предків")
    by_author = BookFactory(author="Леся Українка")
    by_description = BookFactory(description="Роман про козаків")
    BookFactory(title="Інше", author="Хтось", description="Нічого")

    assert list(Book.objects.search("забутих")) == [by_title]
    assert list(Book.objects.search("Українка")) == [by_author]
    assert list(Book.objects.search("козаків")) == [by_description]


def test_search_is_case_insensitive():
    # SQLite folds case for ASCII only; PostgreSQL (ILIKE) also handles Cyrillic.
    book = BookFactory(title="Clean Code")
    assert list(Book.objects.search("clean code")) == [book]


def test_empty_search_returns_everything():
    BookFactory.create_batch(3)
    assert Book.objects.search("").count() == 3


def test_category_with_books_cannot_be_deleted():
    book = BookFactory()
    with pytest.raises(ProtectedError):
        book.category.delete()


def test_categories_annotated_with_available_book_count():
    fantasy = CategoryFactory(name="Fantasy", slug="fantasy")
    BookFactory.create_batch(2, category=fantasy)
    BookFactory(category=fantasy, stock=0)
    empty = CategoryFactory(name="Empty", slug="empty")

    counts = {c.slug: c.book_count for c in categories_with_book_count()}
    assert counts[fantasy.slug] == 2
    assert counts[empty.slug] == 0
