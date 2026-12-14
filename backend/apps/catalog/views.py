from django.conf import settings
from django.db.models import Q
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response

from apps.accounts.models import Role
from core.exceptions import DomainError
from core.images import optimize_image
from core.permissions import read_only_or_role

from .filters import ProductFilter, VehicleFilter
from .models import Category, Product, ProductImage, ProductStatus, Vehicle, VehicleImage
from .serializers import CategorySerializer, ProductImageSerializer, ProductSerializer, VehicleImageSerializer, VehicleSerializer


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    """Catégories de produits (lecture publique, gestion via l'administration)."""
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    pagination_class = None


class ImageUploadMixin:
    """Ajout et suppression de photos (3 maximum, converties en WebP léger)."""
    image_model = None
    image_serializer = None
    image_fk = None

    @action(detail=True, methods=["post"], url_path="images", parser_classes=[MultiPartParser, FormParser])
    def add_image(self, request, pk=None):
        obj = self.get_object()
        related = getattr(obj, "images")
        if related.count() >= settings.MAX_IMAGES_PER_LISTING:
            raise DomainError(f"Maximum {settings.MAX_IMAGES_PER_LISTING} photos par annonce.")
        upload = request.FILES.get("image")
        if not upload:
            raise DomainError("Le champ « image » est obligatoire.")
        img = self.image_model.objects.create(**{self.image_fk: obj, "image": optimize_image(upload)})
        return Response(self.image_serializer(img, context={"request": request}).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["delete"], url_path=r"images/(?P<image_id>\d+)")
    def remove_image(self, request, pk=None, image_id=None):
        obj = self.get_object()
        deleted, _ = obj.images.filter(pk=image_id).delete()
        if not deleted:
            return Response({"detail": "Photo introuvable."}, status=status.HTTP_404_NOT_FOUND)
        return Response(status=status.HTTP_204_NO_CONTENT)


class ProductViewSet(ImageUploadMixin, viewsets.ModelViewSet):
    """Catalogue public ; création et gestion réservées aux agriculteurs (leurs propres annonces)."""
    serializer_class = ProductSerializer
    permission_classes = [read_only_or_role(Role.FARMER)]
    filterset_class = ProductFilter
    search_fields = ["name", "description", "category__name"]
    ordering_fields = ["price", "created_at", "name"]
    image_model, image_serializer, image_fk = ProductImage, ProductImageSerializer, "product"

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Product.objects.none()
        qs = Product.objects.select_related("farmer", "category").prefetch_related("images")
        user = self.request.user
        if self.action in ("list", "retrieve"):
            if user.is_authenticated and user.role == Role.ADMIN:
                return qs
            if user.is_authenticated and self.request.query_params.get("mine"):
                return qs.filter(farmer=user)
            if user.is_authenticated:
                return qs.filter(Q(status=ProductStatus.ACTIVE) | Q(farmer=user))
            return qs.filter(status=ProductStatus.ACTIVE)
        return qs.filter(farmer=user)

    def perform_create(self, serializer):
        serializer.save(farmer=self.request.user)


class VehicleViewSet(ImageUploadMixin, viewsets.ModelViewSet):
    """Offres de transport publiques ; gestion réservée aux transporteurs (leurs propres véhicules)."""
    serializer_class = VehicleSerializer
    permission_classes = [read_only_or_role(Role.CARRIER)]
    filterset_class = VehicleFilter
    search_fields = ["description", "zone"]
    ordering_fields = ["base_price", "capacity_kg", "created_at"]
    image_model, image_serializer, image_fk = VehicleImage, VehicleImageSerializer, "vehicle"

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Vehicle.objects.none()
        qs = Vehicle.objects.select_related("carrier").prefetch_related("images")
        user = self.request.user
        if self.action in ("list", "retrieve"):
            if user.is_authenticated and user.role == Role.ADMIN:
                return qs
            if user.is_authenticated and self.request.query_params.get("mine"):
                return qs.filter(carrier=user)
            if user.is_authenticated:
                return qs.filter(Q(is_available=True) | Q(carrier=user))
            return qs.filter(is_available=True)
        return qs.filter(carrier=user)

    def perform_create(self, serializer):
        serializer.save(carrier=self.request.user)
