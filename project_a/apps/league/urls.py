from django.urls import path
from django.views.generic import TemplateView

app_name = "league"

urlpatterns = [
    # Temporary home page; lesson 2 replaces it with the standings.
    path("", TemplateView.as_view(template_name="league/home.html"), name="home"),
]
