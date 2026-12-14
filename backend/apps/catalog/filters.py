import django_filters as df

from .models import Product, Vehicle


class ProductFilter(df.FilterSet):
    min_price = df.NumberFilter(field_name="price", lookup_expr="gte")
    max_price = df.NumberFilter(field_name="price", lookup_expr="lte")
    region = df.CharFilter(field_name="region", lookup_expr="iexact")
    city = df.CharFilter(field_name="city", lookup_expr="icontains")
    category_name = df.CharFilter(field_name="category__name", lookup_expr="iexact")

    class Meta:
        model = Product
        fields = ["category", "farmer", "region", "city", "category_name", "min_price", "max_price"]


class VehicleFilter(df.FilterSet):
    zone = df.CharFilter(field_name="zone", lookup_expr="icontains")
    max_price = df.NumberFilter(field_name="base_price", lookup_expr="lte")
    min_capacity = df.NumberFilter(field_name="capacity_kg", lookup_expr="gte")

    class Meta:
        model = Vehicle
        fields = ["type", "carrier", "zone", "max_price", "min_capacity"]
