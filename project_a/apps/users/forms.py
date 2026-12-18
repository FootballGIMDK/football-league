from django import forms
from django.contrib.auth.forms import UserCreationForm

from .models import User, clean_unique_email


class RegistrationForm(UserCreationForm):
    class Meta:
        model = User
        fields = ("username", "email", "first_name", "last_name", "position")

    def clean_email(self) -> str:
        return clean_unique_email(self.cleaned_data["email"])


class ProfileForm(forms.ModelForm):
    class Meta:
        model = User
        fields = (
            "first_name",
            "last_name",
            "email",
            "phone",
            "position",
            "preferred_number",
            "photo",
        )
        widgets = {"preferred_number": forms.NumberInput(attrs={"min": 1, "max": 99})}

    def clean_email(self) -> str:
        return clean_unique_email(self.cleaned_data["email"], self.instance)
