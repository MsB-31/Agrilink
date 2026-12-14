from django.contrib import admin

from .models import Order, OrderItem, Review


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ["product", "quantity", "unit_price"]
    can_delete = False


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ["reference", "status", "buyer", "farmer", "products_total", "transport_total", "created_at"]
    list_filter = ["status"]
    search_fields = ["reference", "buyer__full_name", "farmer__full_name"]
    inlines = [OrderItemInline]


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ["order", "author", "target", "rating", "created_at"]
