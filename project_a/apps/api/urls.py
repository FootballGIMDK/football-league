from django.contrib.admin.views.decorators import staff_member_required
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.permissions import IsAdminUser
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from . import google_auth, views

app_name = "api"

# The router generates list/detail URLs for every ViewSet:
# /seasons/ (GET list, POST create), /seasons/<pk>/ (GET, PUT, PATCH, DELETE).
router = DefaultRouter()
router.register("seasons", views.SeasonViewSet, basename="season")
router.register("teams", views.TeamViewSet, basename="team")
router.register("matches", views.MatchViewSet, basename="match")
router.register("goals", views.GoalViewSet, basename="goal")
router.register("applications", views.ApplicationViewSet, basename="application")
router.register("season-entries", views.SeasonEntryViewSet, basename="season-entry")

urlpatterns = [
    path("auth/register/", views.RegisterView.as_view(), name="register"),
    path("auth/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("auth/google/", google_auth.GoogleLoginView.as_view(), name="google_login"),
    path("auth/config/", google_auth.AuthConfigView.as_view(), name="auth_config"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("me/", views.MeView.as_view(), name="me"),
    path("me/memberships/", views.MyMembershipsView.as_view(), name="my-memberships"),
    # API docs are for staff only (league admins, superusers): the server checks it,
    # hiding the link is not enough. The schema is JSON for tools: 401/403.
    # The Swagger page is for people: staff_member_required sends them to the admin
    # login first, then Swagger works with that admin session.
    path("schema/", SpectacularAPIView.as_view(permission_classes=[IsAdminUser]), name="schema"),
    path(
        "docs/",
        staff_member_required(
            SpectacularSwaggerView.as_view(url_name="api:schema", permission_classes=[IsAdminUser])
        ),
        name="docs",
    ),
    path("", include(router.urls)),
]
