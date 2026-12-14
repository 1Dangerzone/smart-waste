"""All API routes. See README.md for the full table."""
from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from apps.accounts.views import AdminUserViewSet, LoginView, MeView, RegisterView
from apps.pickups.views import (AdminRequestViewSet, AdminStatsView, CollectorRequestDetailView,
                                CollectorRequestListView, CollectorStatusView, ResidentRequestViewSet)

router = DefaultRouter()
router.register("requests", ResidentRequestViewSet, basename="resident-requests")
router.register("admin/requests", AdminRequestViewSet, basename="admin-requests")
router.register("admin/users", AdminUserViewSet, basename="admin-users")

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/auth/login/", LoginView.as_view()),
    path("api/auth/refresh/", TokenRefreshView.as_view()),
    path("api/auth/register/", RegisterView.as_view()),
    path("api/auth/me/", MeView.as_view()),
    path("api/admin/stats/", AdminStatsView.as_view()),
    path("api/collector/requests/", CollectorRequestListView.as_view()),
    path("api/collector/requests/<int:pk>/", CollectorRequestDetailView.as_view()),
    path("api/collector/requests/<int:pk>/status/", CollectorStatusView.as_view()),
    path("api/", include(router.urls)),
]
