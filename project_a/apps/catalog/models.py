from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import Count, Q, QuerySet
from django.urls import reverse
from django.utils.translation import gettext_lazy as _


class Category(models.Model):
    name = models.CharField(_("name"), max_length=100, unique=True)
    slug = models.SlugField(_("slug"), max_length=100, unique=True)

    class Meta:
        ordering = ["name"]
        verbose_name = _("category")
        verbose_name_plural = _("categories")

    def __str__(self) -> str:
        return self.name


class BookQuerySet(models.QuerySet):
    def available(self) -> "BookQuerySet":
        return self.filter(is_active=True, stock__gt=0)

    def search(self, query: str) -> "BookQuerySet":
        if not query:
            return self
        return self.filter(
            Q(title__icontains=query) | Q(author__icontains=query) | Q(description__icontains=query)
        )


class Book(models.Model):
    title = models.CharField(_("title"), max_length=255)
    author = models.CharField(_("author"), max_length=255)
    price = models.DecimalField(
        _("price"),
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    description = models.TextField(_("description"), blank=True)
    stock = models.PositiveIntegerField(_("stock"), default=0)
    category = models.ForeignKey(
        Category,
        verbose_name=_("category"),
        on_delete=models.PROTECT,
        related_name="books",
    )
    is_active = models.BooleanField(_("active"), default=True)
    created_at = models.DateTimeField(_("created at"), auto_now_add=True)
    updated_at = models.DateTimeField(_("updated at"), auto_now=True)

    objects = BookQuerySet.as_manager()

    class Meta:
        ordering = ["-created_at"]
        verbose_name = _("book")
        verbose_name_plural = _("books")
        indexes = [models.Index(fields=["title"]), models.Index(fields=["author"])]

    def __str__(self) -> str:
        return f"{self.title} — {self.author}"

    def get_absolute_url(self) -> str:
        return reverse("catalog:book-detail", kwargs={"pk": self.pk})

    @property
    def in_stock(self) -> bool:
        return self.stock > 0


def categories_with_book_count() -> QuerySet[Category]:
    """Categories annotated with the number of available books."""
    return Category.objects.annotate(
        book_count=Count("books", filter=Q(books__is_active=True, books__stock__gt=0))
    )
