from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class OrderStatus(models.TextChoices):
    CREATED = "CREATED", "Créée"
    PAID_ESCROW = "PAID_ESCROW", "Payée, en séquestre"
    ACCEPTED = "ACCEPTED", "Acceptée"
    IN_TRANSIT = "IN_TRANSIT", "En transport"
    DELIVERED = "DELIVERED", "Livrée"
    VALIDATED = "VALIDATED", "Validée, fonds libérés"
    DISPUTED = "DISPUTED", "Litige"
    CANCELLED = "CANCELLED", "Annulée"


class Order(models.Model):
    reference = models.CharField(max_length=20, unique=True, blank=True)
    buyer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="orders_as_buyer")
    farmer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="orders_as_farmer")
    vehicle = models.ForeignKey("catalog.Vehicle", null=True, blank=True, on_delete=models.SET_NULL, related_name="orders")
    status = models.CharField(max_length=12, choices=OrderStatus.choices, default=OrderStatus.CREATED)
    products_total = models.DecimalField(max_digits=12, decimal_places=0, default=0)
    transport_total = models.DecimalField(max_digits=12, decimal_places=0, default=0)
    commission = models.DecimalField(max_digits=12, decimal_places=0, default=0)
    delivery_city = models.CharField(max_length=80)
    delivery_address = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    validated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        verbose_name = "commande"
        ordering = ["-created_at", "-id"]
        indexes = [models.Index(fields=["status", "delivered_at"])]

    @property
    def total(self):
        return self.products_total + self.transport_total

    @property
    def carrier(self):
        return self.vehicle.carrier if self.vehicle_id else None

    def __str__(self):
        return self.reference or f"Commande #{self.pk}"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey("catalog.Product", on_delete=models.PROTECT, related_name="order_items")
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=12, decimal_places=0)

    @property
    def line_total(self):
        return self.quantity * self.unit_price


class Review(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="reviews")
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reviews_written")
    target = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reviews_received")
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [("order", "author", "target")]
        ordering = ["-created_at"]
