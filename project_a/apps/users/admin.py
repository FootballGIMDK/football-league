from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.utils.translation import gettext_lazy as _

from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    fieldsets = (
        *BaseUserAdmin.fieldsets,
        (_("Player"), {"fields": ("phone", "position", "preferred_number", "photo")}),
    )
    add_fieldsets = (*BaseUserAdmin.add_fieldsets, (None, {"fields": ("email", "phone")}))
    list_display = ("username", "email", "first_name", "last_name", "position", "is_staff")
    list_filter = (*BaseUserAdmin.list_filter, "position")
