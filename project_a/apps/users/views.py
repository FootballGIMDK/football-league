from typing import Any

from django.contrib import messages
from django.contrib.auth import login
from django.contrib.auth.mixins import LoginRequiredMixin
from django.urls import reverse_lazy
from django.utils.translation import gettext_lazy as _
from django.views.generic import CreateView, UpdateView

from .forms import ProfileForm, RegistrationForm
from .models import User


class RegisterView(CreateView):
    form_class = RegistrationForm
    template_name = "users/register.html"
    success_url = reverse_lazy("users:profile")

    def form_valid(self, form: RegistrationForm) -> Any:
        response = super().form_valid(form)
        # The post_save signal has already added the user to the "Players" group.
        login(self.request, self.object)
        messages.success(self.request, _("Welcome to the league!"))
        return response


class ProfileView(LoginRequiredMixin, UpdateView):
    form_class = ProfileForm
    template_name = "users/profile.html"
    success_url = reverse_lazy("users:profile")

    def get_object(self, queryset: Any = None) -> User:
        # Always the current user: nobody can edit someone else's profile by URL.
        return self.request.user  # type: ignore[return-value]

    def get_context_data(self, **kwargs: Any) -> dict[str, Any]:
        context = super().get_context_data(**kwargs)
        context["memberships"] = self.request.user.memberships.select_related("team")
        return context

    def form_valid(self, form: ProfileForm) -> Any:
        messages.success(self.request, _("Profile saved."))
        return super().form_valid(form)
