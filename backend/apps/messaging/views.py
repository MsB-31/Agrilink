from django.db.models import Q
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.catalog.models import Product
from apps.orders.models import Order
from core.exceptions import DomainError
from core.notifications import notify

from .models import Conversation, Message
from .serializers import ConversationCreateSerializer, ConversationSerializer, MessageSerializer


class ConversationViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """Messagerie : conversations de l'utilisateur, rattachées à une commande ou à un produit."""
    serializer_class = ConversationSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Conversation.objects.none()
        return (Conversation.objects.filter(participants=self.request.user)
                .select_related("order", "product").prefetch_related("participants", "messages").distinct())

    def create(self, request):
        s = ConversationCreateSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        user = request.user
        if s.validated_data.get("order"):
            order = Order.objects.filter(pk=s.validated_data["order"]).filter(
                Q(buyer=user) | Q(farmer=user) | Q(vehicle__carrier=user)).first()
            if not order:
                raise DomainError("Commande introuvable ou non accessible.")
            conv = Conversation.objects.filter(order=order).first()
            if not conv:
                conv = Conversation.objects.create(order=order)
                members = {order.buyer, order.farmer} | ({order.vehicle.carrier} if order.vehicle_id else set())
                conv.participants.set(members)
        else:
            product = Product.objects.select_related("farmer").filter(pk=s.validated_data["product"]).first()
            if not product:
                raise DomainError("Produit introuvable.")
            if product.farmer_id == user.id:
                raise DomainError("Vous ne pouvez pas vous écrire à vous-même.")
            conv = Conversation.objects.filter(product=product, order__isnull=True, participants=user).filter(participants=product.farmer).first()
            if not conv:
                conv = Conversation.objects.create(product=product)
                conv.participants.set({user, product.farmer})
        return Response(ConversationSerializer(conv, context={"request": request}).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["get", "post"], url_path="messages")
    def messages(self, request, pk=None):
        conv = self.get_object()
        if request.method == "POST":
            s = MessageSerializer(data=request.data)
            s.is_valid(raise_exception=True)
            msg = Message.objects.create(conversation=conv, sender=request.user, content=s.validated_data["content"].strip())
            for other in conv.participants.exclude(pk=request.user.pk):
                notify(other, "Nouveau message", f"{request.user.full_name} vous a écrit sur AgriLink.")
            return Response(MessageSerializer(msg).data, status=status.HTTP_201_CREATED)
        conv.messages.exclude(sender=request.user).filter(is_read=False).update(is_read=True)
        return Response(MessageSerializer(conv.messages.select_related("sender"), many=True).data)
