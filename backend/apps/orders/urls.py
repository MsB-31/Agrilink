from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import OrderViewSet

router = DefaultRouter(trailing_slash=False)
router.register("orders", OrderViewSet, basename="order")
# POST /api/orders : création (l'action « create_order » est exposée sur la racine de la collection)
urlpatterns = [path("orders", OrderViewSet.as_view({"get": "list", "post": "create_order"}), name="order-list")] + router.urls
