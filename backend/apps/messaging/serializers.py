from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema, extend_schema_field
from rest_framework import serializers

from apps.accounts.serializers import PublicUserSerializer

from .models import Conversation, Message


class MessageSerializer(serializers.ModelSerializer):
    sender = PublicUserSerializer(read_only=True)

    class Meta:
        model = Message
        fields = ["id", "sender", "content", "is_read", "sent_at"]
        read_only_fields = ["id", "sender", "is_read", "sent_at"]


class ConversationSerializer(serializers.ModelSerializer):
    participants = PublicUserSerializer(many=True, read_only=True)
    order_reference = serializers.CharField(source="order.reference", read_only=True, default=None)
    product_name = serializers.CharField(source="product.name", read_only=True, default=None)
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = ["id", "order", "order_reference", "product", "product_name", "participants", "last_message", "unread_count", "created_at"]

    @extend_schema_field(OpenApiTypes.OBJECT)
    def get_last_message(self, obj):
        m = obj.messages.last()
        return MessageSerializer(m).data if m else None

    @extend_schema_field(OpenApiTypes.INT)
    def get_unread_count(self, obj):
        user = self.context["request"].user
        return obj.messages.filter(is_read=False).exclude(sender=user).count()


class ConversationCreateSerializer(serializers.Serializer):
    order = serializers.IntegerField(required=False)
    product = serializers.IntegerField(required=False)

    def validate(self, attrs):
        if bool(attrs.get("order")) == bool(attrs.get("product")):
            raise serializers.ValidationError("Indiquez soit « order », soit « product ».")
        return attrs
