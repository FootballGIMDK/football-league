from django.conf import settings
from django.conf.urls.i18n import i18n_patterns
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def health(request):
    return JsonResponse({"status": "ok"})


urlpatterns = [
    path("health/", health, name="health"),
    path("i18n/", include("django.conf.urls.i18n")),
    path("api/v1/", include("apps.api.urls")),
]

urlpatterns += i18n_patterns(
    path("admin/", admin.site.urls),
    path("accounts/", include("django.contrib.auth.urls")),
    path("accounts/", include("apps.users.urls")),
    path("", include("apps.league.urls")),
)

if settings.DEBUG:
    # In development Django serves uploaded files itself; in production NGINX does it.
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
