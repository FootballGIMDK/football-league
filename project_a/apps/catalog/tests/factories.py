from decimal import Decimal

import factory

from apps.catalog.models import Book, Category


class CategoryFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Category
        django_get_or_create = ("slug",)

    name = factory.Sequence(lambda n: f"Category {n}")
    slug = factory.Sequence(lambda n: f"category-{n}")


class BookFactory(factory.django.DjangoModelFactory):
    class Meta:
        model = Book

    title = factory.Sequence(lambda n: f"Book {n}")
    author = factory.Faker("name")
    price = Decimal("199.99")
    description = factory.Faker("sentence")
    stock = 10
    category = factory.SubFactory(CategoryFactory)
