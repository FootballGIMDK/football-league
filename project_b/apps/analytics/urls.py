from django.urls import path

from . import views

urlpatterns = [
    path("results/", views.ResultListCreateView.as_view(), name="results"),
    path("stats/summary/", views.SummaryView.as_view(), name="summary"),
    path("stats/teams/", views.TeamStatsView.as_view(), name="team-stats"),
]
