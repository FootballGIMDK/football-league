from django.urls import path

from . import views

app_name = "league"

urlpatterns = [
    path("", views.HomeView.as_view(), name="home"),
    path("fixtures/", views.FixtureListView.as_view(), name="fixtures"),
    path("analytics/", views.AnalyticsView.as_view(), name="analytics"),
    path("scorers/", views.TopScorersView.as_view(), name="scorers"),
    path("teams/", views.TeamListView.as_view(), name="team_list"),
    path("teams/<slug:slug>/", views.TeamDetailView.as_view(), name="team_detail"),
    path("matches/<int:pk>/", views.MatchDetailView.as_view(), name="match_detail"),
]
