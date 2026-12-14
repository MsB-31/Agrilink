from django.db.models import Q
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.models import Role
from apps.disputes.services import open_dispute
from core.exceptions import DomainError
from core.permissions import has_role

from . import services
from .models import Order, OrderStatus, Review
from .serializers import (AcceptSerializer, DisputeInputSerializer, OrderCreateSerializer, OrderSerializer,
                          PaySerializer, ReviewSerializer)


class OrderViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """Commandes de l'utilisateur connecté (acheteur, agriculteur ou transporteur concerné)."""
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ["status"]
    ordering_fields = ["created_at", "products_total"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Order.objects.none()
        qs = Order.objects.select_related("buyer", "farmer", "vehicle__carrier", "dispute").prefetch_related("items__product")
        user = self.request.user
        if user.role == Role.ADMIN:
            return qs
        return qs.filter(Q(buyer=user) | Q(farmer=user) | Q(vehicle__carrier=user))

    def _respond(self, order, code=status.HTTP_200_OK):
        order = self.get_queryset().get(pk=order.pk)
        return Response(OrderSerializer(order, context={"request": self.request}).data, status=code)

    def get_permissions(self):
        if self.action == "create_order":
            return [has_role(Role.BUYER)()]
        return super().get_permissions()

    def create_order(self, request):
        """Crée une commande (acheteur) : produits d'un seul agriculteur, transporteur facultatif."""
        s = OrderCreateSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        order = services.create_order(request.user, s.validated_data["items"], s.validated_data.get("vehicle"),
                                      s.validated_data["delivery_city"], s.validated_data.get("delivery_address", ""))
        return self._respond(order, status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], permission_classes=[has_role(Role.BUYER)])
    def pay(self, request, pk=None):
        """Paiement simulé : les fonds sont bloqués en séquestre."""
        s = PaySerializer(data=request.data)
        s.is_valid(raise_exception=True)
        return self._respond(services.pay(self.get_object(), request.user, **s.validated_data))

    @action(detail=True, methods=["post"], permission_classes=[has_role(Role.BUYER)])
    def cancel(self, request, pk=None):
        return self._respond(services.cancel_by_buyer(self.get_object(), request.user))

    @action(detail=True, methods=["post"], permission_classes=[has_role(Role.FARMER)])
    def accept(self, request, pk=None):
        """L'agriculteur accepte (accept=true) ou refuse (accept=false, remboursement) la commande."""
        s = AcceptSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        return self._respond(services.farmer_decision(self.get_object(), request.user, s.validated_data["accept"]))

    @action(detail=True, methods=["post"], permission_classes=[has_role(Role.CARRIER, Role.FARMER)])
    def transport(self, request, pk=None):
        """Prise en charge de la marchandise (transporteur, ou agriculteur si aucun transporteur)."""
        return self._respond(services.start_transport(self.get_object(), request.user))

    @action(detail=True, methods=["post"], permission_classes=[has_role(Role.CARRIER, Role.FARMER)])
    def delivered(self, request, pk=None):
        return self._respond(services.mark_delivered(self.get_object(), request.user))

    @action(detail=True, methods=["post"], permission_classes=[has_role(Role.BUYER)])
    def confirm(self, request, pk=None):
        """Confirmation de réception par l'acheteur : libération des fonds."""
        return self._respond(services.confirm_by_buyer(self.get_object(), request.user))

    @action(detail=True, methods=["post"], permission_classes=[has_role(Role.BUYER)])
    def dispute(self, request, pk=None):
        """Signale un problème : les fonds sont gelés jusqu'à la décision de l'administrateur."""
        s = DisputeInputSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        open_dispute(self.get_object(), request.user, s.validated_data["reason"])
        return self._respond(self.get_object())

    @action(detail=True, methods=["post"], permission_classes=[has_role(Role.BUYER)])
    def reviews(self, request, pk=None):
        """Note l'agriculteur ou le transporteur après validation de la commande."""
        order = self.get_object()
        if order.buyer_id != request.user.id:
            raise DomainError("Seul l'acheteur peut noter.")
        if order.status != OrderStatus.VALIDATED:
            raise DomainError("Vous pouvez noter une fois la commande validée.")
        s = ReviewSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        target = s.validated_data["target"]
        allowed = {order.farmer_id} | ({order.vehicle.carrier_id} if order.vehicle_id else set())
        if target.id not in allowed:
            raise DomainError("Vous ne pouvez noter que l'agriculteur ou le transporteur de cette commande.")
        if Review.objects.filter(order=order, author=request.user, target=target).exists():
            raise DomainError("Vous avez déjà noté cette personne pour cette commande.")
        review = Review.objects.create(order=order, author=request.user, **s.validated_data)
        return Response(ReviewSerializer(review).data, status=status.HTTP_201_CREATED)
