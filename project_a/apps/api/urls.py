from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from . import views

app_name = "api"

# The router generates list/detail URLs for every ViewSet:
# /seasons/ (GET list, POST create), /seasons/<pk>/ (GET, PUT, PATCH, DELETE).
router = DefaultRouter()
router.register("seasons", views.SeasonViewSet, basename="season")
router.register("teams", views.TeamViewSet, basename="team")
router.register("matches", views.MatchViewSet, basename="match")
router.register("goals", views.GoalViewSet, basename="goal")

urlpatterns = [
    path("auth/register/", views.RegisterView.as_view(), name="register"),
    path("auth/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("me/", views.MeView.as_view(), name="me"),
    path("schema/", SpectacularAPIView.as_view(), name="schema"),
    path("docs/", SpectacularSwaggerView.as_view(url_name="api:schema"), name="docs"),
    path("", include(router.urls)),
]
