from decimal import Decimal

from django.db.models import Count, Sum
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework import mixins, permissions, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import Role, User
from apps.accounts.serializers import MeSerializer
from apps.catalog.models import Product, Vehicle
from apps.catalog.serializers import ProductSerializer, VehicleSerializer
from apps.disputes.models import Dispute
from apps.disputes.serializers import DisputeSerializer
from apps.disputes.services import resolve_dispute
from apps.orders.models import Order, OrderStatus
from apps.payments.models import EscrowTransaction, TxStatus, TxType
from core.permissions import IsAdminRole


class AdminUserSerializer(MeSerializer):
    class Meta(MeSerializer.Meta):
        fields = MeSerializer.Meta.fields + ["is_active"]
        read_only_fields = ["id", "email", "role", "full_name", "phone", "region", "city", "main_crop", "coverage_zone", "date_joined"]


class AdminUserViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    """Valider ou suspendre des comptes (champs modifiables : is_verified, is_active)."""
    queryset = User.objects.exclude(role=Role.ADMIN)
    serializer_class = AdminUserSerializer
    permission_classes = [IsAdminRole]
    filterset_fields = ["role", "is_verified", "is_active"]
    search_fields = ["email", "full_name", "phone"]
    http_method_names = ["get", "patch", "head", "options"]


class ModerateProductSerializer(ProductSerializer):
    class Meta(ProductSerializer.Meta):
        read_only_fields = [f for f in ProductSerializer.Meta.fields if f != "status"]


class ModerateVehicleSerializer(VehicleSerializer):
    class Meta(VehicleSerializer.Meta):
        read_only_fields = [f for f in VehicleSerializer.Meta.fields if f != "is_available"]


class AdminProductViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin,
                          mixins.DestroyModelMixin, viewsets.GenericViewSet):
    """Modération des annonces de produits (mise en pause ou suppression)."""
    queryset = Product.objects.select_related("farmer", "category").prefetch_related("images")
    serializer_class = ModerateProductSerializer
    permission_classes = [IsAdminRole]
    filterset_fields = ["status", "category", "farmer"]
    search_fields = ["name"]
    http_method_names = ["get", "patch", "delete", "head", "options"]


class AdminVehicleViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin,
                          mixins.DestroyModelMixin, viewsets.GenericViewSet):
    """Modération des offres de transport."""
    queryset = Vehicle.objects.select_related("carrier").prefetch_related("images")
    serializer_class = ModerateVehicleSerializer
    permission_classes = [IsAdminRole]
    filterset_fields = ["type", "is_available", "carrier"]
    http_method_names = ["get", "patch", "delete", "head", "options"]


class ResolveSerializer(serializers.Serializer):
    decision = serializers.ChoiceField(choices=["RELEASE", "REFUND"])


class AdminDisputeViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """Litiges à arbitrer : libérer les fonds (RELEASE) ou rembourser l'acheteur (REFUND)."""
    queryset = Dispute.objects.select_related("order", "opened_by")
    serializer_class = DisputeSerializer
    permission_classes = [IsAdminRole]
    filterset_fields = ["status"]

    @action(detail=True, methods=["post"])
    def resolve(self, request, pk=None):
        s = ResolveSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        dispute = resolve_dispute(self.get_object(), request.user, s.validated_data["decision"])
        return Response(DisputeSerializer(dispute).data)


class StatsView(APIView):
    """Indicateurs du tableau de bord administrateur."""
    permission_classes = [IsAdminRole]

    @extend_schema(responses={200: OpenApiTypes.OBJECT})
    def get(self, request):
        users = {r["role"]: r["n"] for r in User.objects.values("role").annotate(n=Count("id"))}
        orders = {r["status"]: r["n"] for r in Order.objects.values("status").annotate(n=Count("id"))}
        done = EscrowTransaction.objects.filter(status=TxStatus.DONE)
        total = lambda t: int(done.filter(type=t).aggregate(s=Sum("amount"))["s"] or Decimal(0))  # noqa: E731
        return Response({
            "users": users,
            "pending_verification": User.objects.filter(is_verified=False).exclude(role__in=[Role.BUYER, Role.ADMIN]).count(),
            "orders": orders,
            "open_disputes": Dispute.objects.filter(status="OPEN").count(),
            "volume_in_escrow": total(TxType.PAYMENT) - total(TxType.REFUND) - total(TxType.RELEASE_FARMER) - total(TxType.RELEASE_CARRIER) - total(TxType.COMMISSION),
            "volume_released": total(TxType.RELEASE_FARMER) + total(TxType.RELEASE_CARRIER),
            "commissions": total(TxType.COMMISSION),
            "active_products": Product.objects.filter(status="ACTIVE").count(),
            "available_vehicles": Vehicle.objects.filter(is_available=True).count(),
        })
