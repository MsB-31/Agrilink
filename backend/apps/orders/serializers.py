from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema, extend_schema_field
from rest_framework import serializers

from apps.accounts.serializers import ContactUserSerializer
from apps.catalog.models import Product, Vehicle

from .models import Order, OrderItem, Review


class OrderItemInputSerializer(serializers.Serializer):
    product = serializers.PrimaryKeyRelatedField(queryset=Product.objects.all())
    quantity = serializers.IntegerField(min_value=1)


class OrderCreateSerializer(serializers.Serializer):
    items = OrderItemInputSerializer(many=True, allow_empty=False)
    vehicle = serializers.PrimaryKeyRelatedField(queryset=Vehicle.objects.all(), required=False, allow_null=True)
    delivery_city = serializers.CharField(max_length=80)
    delivery_address = serializers.CharField(max_length=200, required=False, allow_blank=True)


class PaySerializer(serializers.Serializer):
    provider = serializers.ChoiceField(choices=["MTN_MOMO", "ORANGE_MONEY"])
    phone = serializers.CharField(max_length=20)


class AcceptSerializer(serializers.Serializer):
    accept = serializers.BooleanField(default=True)


class DisputeInputSerializer(serializers.Serializer):
    reason = serializers.CharField(max_length=300)


class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    unit = serializers.CharField(source="product.unit", read_only=True)
    line_total = serializers.DecimalField(max_digits=12, decimal_places=0, read_only=True)

    class Meta:
        model = OrderItem
        fields = ["id", "product", "product_name", "unit", "quantity", "unit_price", "line_total"]


class OrderSerializer(serializers.ModelSerializer):
    buyer = ContactUserSerializer(read_only=True)
    farmer = ContactUserSerializer(read_only=True)
    carrier = ContactUserSerializer(read_only=True)
    items = OrderItemSerializer(many=True, read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    total = serializers.DecimalField(max_digits=12, decimal_places=0, read_only=True)
    vehicle_label = serializers.SerializerMethodField()
    dispute_status = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = ["id", "reference", "status", "status_label", "buyer", "farmer", "carrier", "vehicle", "vehicle_label",
                  "items", "products_total", "transport_total", "commission", "total", "delivery_city",
                  "delivery_address", "dispute_status", "created_at", "paid_at", "delivered_at", "validated_at"]

    @extend_schema_field(OpenApiTypes.STR)
    def get_vehicle_label(self, obj):
        return str(obj.vehicle) if obj.vehicle_id else None

    @extend_schema_field(OpenApiTypes.STR)
    def get_dispute_status(self, obj):
        d = getattr(obj, "dispute", None)
        return d.status if d else None


class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ["id", "order", "author", "target", "rating", "comment", "created_at"]
        read_only_fields = ["id", "order", "author", "created_at"]
