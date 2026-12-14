from django.views.generic import DetailView, ListView

from .models import Book, categories_with_book_count


class BookQuerysetMixin:
    """Shared queryset for public book pages: only available books, category joined."""

    def get_queryset(self):
        return Book.objects.available().select_related("category")


class BookListView(BookQuerysetMixin, ListView):
    model = Book
    paginate_by = 20
    context_object_name = "books"

    def get_queryset(self):
        queryset = super().get_queryset().search(self.request.GET.get("q", ""))
        category = self.request.GET.get("category")
        if category:
            queryset = queryset.filter(category__slug=category)
        return queryset

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context["categories"] = categories_with_book_count()
        context["query"] = self.request.GET.get("q", "")
        return context


class BookDetailView(BookQuerysetMixin, DetailView):
    model = Book
    context_object_name = "book"
