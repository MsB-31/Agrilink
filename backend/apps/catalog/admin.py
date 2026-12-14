from django.contrib import admin

from .models import Category, Product, ProductImage, Vehicle, VehicleImage


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 0


class VehicleImageInline(admin.TabularInline):
    model = VehicleImage
    extra = 0


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    search_fields = ["name"]


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ["name", "farmer", "category", "price", "stock", "region", "status"]
    list_filter = ["status", "category", "region"]
    search_fields = ["name", "farmer__full_name"]
    inlines = [ProductImageInline]


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = ["type", "carrier", "capacity_kg", "zone", "base_price", "is_available"]
    list_filter = ["type", "is_available"]
    inlines = [VehicleImageInline]
