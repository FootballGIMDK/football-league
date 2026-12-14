from django.contrib import admin

from .models import Book, Category


class BookInline(admin.TabularInline):
    model = Book
    extra = 0
    fields = ("title", "author", "price", "stock", "is_active")
    show_change_link = True


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug")
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}
    inlines = [BookInline]


@admin.register(Book)
class BookAdmin(admin.ModelAdmin):
    list_display = ("title", "author", "category", "price", "stock", "is_active")
    list_filter = ("category", "is_active", "created_at")
    list_editable = ("price", "stock", "is_active")
    search_fields = ("title", "author", "description")
    list_select_related = ("category",)
