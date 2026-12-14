from rest_framework import serializers

from apps.accounts.serializers import PublicUserSerializer

from .models import Category, Product, ProductImage, Vehicle, VehicleImage


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name"]


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "image"]


class VehicleImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = VehicleImage
        fields = ["id", "image"]


class ProductSerializer(serializers.ModelSerializer):
    farmer = PublicUserSerializer(read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = ["id", "farmer", "category", "category_name", "name", "description", "price", "unit", "stock",
                  "min_quantity", "region", "city", "status", "images", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate(self, attrs):
        stock = attrs.get("stock", getattr(self.instance, "stock", 0))
        minimum = attrs.get("min_quantity", getattr(self.instance, "min_quantity", 1))
        if minimum < 1:
            raise serializers.ValidationError({"min_quantity": "La quantité minimale doit être d'au moins 1."})
        if stock and minimum > stock:
            raise serializers.ValidationError({"min_quantity": "La quantité minimale dépasse le stock."})
        return attrs


class VehicleSerializer(serializers.ModelSerializer):
    carrier = PublicUserSerializer(read_only=True)
    type_label = serializers.CharField(source="get_type_display", read_only=True)
    images = VehicleImageSerializer(many=True, read_only=True)

    class Meta:
        model = Vehicle
        fields = ["id", "carrier", "type", "type_label", "description", "capacity_kg", "zone", "base_price",
                  "is_available", "images", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate_capacity_kg(self, value):
        if value < 1:
            raise serializers.ValidationError("La capacité doit être positive.")
        return value
