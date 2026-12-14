from django.urls import path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter(trailing_slash=False)
router.register("users", views.AdminUserViewSet, basename="admin-user")
router.register("products", views.AdminProductViewSet, basename="admin-product")
router.register("vehicles", views.AdminVehicleViewSet, basename="admin-vehicle")
router.register("disputes", views.AdminDisputeViewSet, basename="admin-dispute")
urlpatterns = [path("stats", views.StatsView.as_view(), name="admin-stats")] + router.urls
